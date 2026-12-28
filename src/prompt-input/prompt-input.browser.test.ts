import { expect, test } from "vitest";
import { flush, frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

const field = (app: ReturnType<typeof mount>, name = "Message") =>
  app.getByRole<HTMLTextAreaElement>("textbox", { name });
const button = (app: ReturnType<typeof mount>, name: string) =>
  app.getByRole<HTMLButtonElement>("button", { name });
const text = (app: ReturnType<typeof mount>, id: string) => app.getByTestId(id).textContent;

test("Enter sends the text and empties the field, and Shift+Enter starts a new line", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "  one{Shift>}{Enter}{/Shift}two ");
  expect(field(app).value).toBe("  one\ntwo ");
  await app.user.keyboard("{Enter}");
  expect(field(app).value).toBe("");
  await expect.poll(() => text(app, "sent")).toBe("one\ntwo");
});

test("nothing is sent while there is no text, or only space", async () => {
  const app = mount(basic);
  expect(button(app, "Send").getAttribute("aria-disabled")).toBe("true");
  await app.user.type(field(app), "  {Enter}");
  await app.user.click(button(app, "Send"), { force: true });
  await frame();
  expect(text(app, "sent")).toBe("");
  expect(field(app).value).toBe("  ");
  await app.user.type(field(app), "a");
  expect(button(app, "Send").hasAttribute("aria-disabled")).toBe(false);
});

test("the button sends, and the field has the focus again", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "one");
  await app.user.click(button(app, "Send"));
  expect(document.activeElement).toBe(field(app));
  await expect.poll(() => text(app, "sent")).toBe("one");
});

test("a second text waits until the first has arrived, and stays in the field", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "one{Enter}two{Enter}");
  expect(app.getByTestId("form").hasAttribute("data-sending")).toBe(true);
  expect(field(app).value).toBe("two");
  expect(text(app, "sent")).toBe("one");
  await app.user.click(button(app, "answer"));
  await expect.poll(() => app.getByTestId("form").hasAttribute("data-sending")).toBe(false);
  await app.user.type(field(app), "{Enter}");
  await expect.poll(() => text(app, "sent")).toBe("one|two");
});

test("a text that wasn't delivered is back in the field, before what was typed since", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "one{Enter}two");
  await app.user.click(button(app, "fail"));
  await expect.poll(() => field(app).value).toBe("one\ntwo");
  expect(text(app, "errors")).toBe("1");
  await app.user.click(field(app));
  await app.user.keyboard("{Enter}");
  await expect.poll(() => text(app, "sent")).toBe("one|one\ntwo");
  await app.user.click(button(app, "fail"));
  await expect.poll(() => field(app).value).toBe("one\ntwo");
});

test("while a reply is written the same button stops it, and Enter does nothing to it", async () => {
  const app = mount(basic);
  const send = button(app, "Send");
  await app.user.click(button(app, "reply"));
  expect(button(app, "Stop")).toBe(send);
  await app.user.type(field(app), "next{Enter}");
  expect(field(app).value).toBe("next");
  expect(text(app, "stops")).toBe("0");
  await app.user.click(send);
  await expect.poll(() => text(app, "stops")).toBe("1");
  expect(field(app).value).toBe("next");
  expect(text(app, "sent")).toBe("");
});

test("the second press of a double click on Send doesn't stop the reply", async () => {
  const app = mount(basic);
  await app.user.click(button(app, "reply"));
  button(app, "Stop").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 2 }));
  flush();
  await frame();
  expect(text(app, "stops")).toBe("0");
});

test("a double click on Stop, or a key that is held, doesn't send what is in the field", async () => {
  const app = mount(basic);
  await app.user.click(button(app, "reply"));
  await app.user.type(field(app), "not finished");
  await app.user.dblClick(button(app, "Stop"));
  await expect.poll(() => text(app, "stops")).toBe("1");
  expect(field(app).value).toBe("not finished");
  button(app, "Send").focus();
  await app.user.keyboard("{Enter>3}");
  await frame();
  expect(text(app, "sent")).toBe("not finished");
  await app.user.click(button(app, "answer"));
  await app.user.click(button(app, "reply"));
  await app.user.type(field(app), "nor this");
  button(app, "Stop").focus();
  await app.user.keyboard("{Enter>3}");
  await frame();
  expect(text(app, "stops")).toBe("2");
  expect(field(app).value).toBe("nor this");
});

test("a reset puts the first text back", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "one");
  app.getByTestId<HTMLFormElement>("form").reset();
  await expect.poll(() => button(app, "Send").getAttribute("aria-disabled")).toBe("true");
  expect(field(app).value).toBe("");
  // A text that the app holds is the app's.
  await app.user.type(field(app, "Controlled"), "!");
  field(app, "Controlled").form!.reset();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(field(app, "Controlled").value).toBe("draft!");
});

test("a failure is told to the app when the prompt input is gone by then", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "one{Enter}");
  await expect.poll(() => text(app, "sent")).toBe("one");
  await app.user.click(button(app, "leave"));
  expect(app.queryByTestId("form")).toBeNull();
  await app.user.click(button(app, "fail"));
  await expect.poll(() => text(app, "errors")).toBe("1");
  // The field it would be put back in isn't there: the app's text is left alone.
  expect(text(app, "typed")).toBe("");
});

test("a key that is held to go on goes past the button", async () => {
  const app = mount(basic);
  await app.user.click(field(app));
  await app.user.keyboard("{Tab>3}");
  expect(document.activeElement).toBe(button(app, "fail"));
});

test("Enter that ends a composition doesn't send", async () => {
  const app = mount(basic);
  await app.user.type(field(app), "かな");
  field(app).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }),
  );
  await frame();
  expect(field(app).value).toBe("かな");
  expect(text(app, "sent")).toBe("");
});

test("controlled: the app holds the text, and it is empty once sent", async () => {
  const app = mount(basic);
  const box = field(app, "Controlled");
  expect(box.value).toBe("draft");
  await app.user.type(box, "!{Enter}");
  await expect.poll(() => text(app, "controlled")).toBe("");
  expect(box.value).toBe("");
  await expect.poll(() => text(app, "sent")).toBe("draft!");
});

test("disabled: the field is, and nothing is sent", async () => {
  const app = mount(basic);
  expect(field(app, "Disabled").disabled).toBe(true);
  await app.user.click(button(app, "Send disabled"), { force: true });
  await frame();
  expect(text(app, "sent")).toBe("");
});
