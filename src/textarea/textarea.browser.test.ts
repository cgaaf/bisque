import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

const box = (mounted: ReturnType<typeof mount>, name: string) =>
  mounted.getByRole<HTMLTextAreaElement>("textbox", { name });

test("controlled: shows the value and reports each change", async () => {
  const app = mount(basic);
  const bio = box(app, "Bio");
  expect(bio.tagName).toBe("TEXTAREA");
  expect(bio.value).toBe("initial");
  await app.user.fill(bio, "line one\nline two");
  expect(app.getByTestId("bio").textContent).toBe("line one\nline two");
  expect(bio.value).toBe("line one\nline two");
});

test("uncontrolled: starts at defaultValue and submits with its form", async () => {
  const app = mount(basic);
  const notes = box(app, "Notes");
  expect(notes.value).toBe("draft");
  await app.user.type(notes, "!");
  const data = new FormData(app.getByTestId("form") as HTMLFormElement);
  expect(data.get("notes")).toBe("draft!");
  expect(data.get("bio")).toBe("initial");
});

test("inside a field: labelled, described, named and validated by it", async () => {
  const app = mount(basic);
  const message = box(app, "Message");
  expect(message.name).toBe("message");
  expect(message.getAttribute("aria-describedby")).toBe(app.getByTestId("message-description").id);
  await app.user.type(message, "a");
  expect(message.hasAttribute("data-dirty")).toBe(true);
  await app.user.clear(message);
  expect(app.getByTestId("message-error").textContent).toBe("Write a message");
  expect(message.getAttribute("aria-invalid")).toBe("true");
  await app.user.type(message, "Hello");
  expect(app.queryByTestId("message-error")).toBeNull();
  expect(message.hasAttribute("data-valid")).toBe(true);
  expect(box(app, "Reply").disabled).toBe(true);
});

test("a form reset returns an uncontrolled textarea to its default, reported once, and keeps a controlled one", async () => {
  const app = mount(basic);
  await app.user.type(box(app, "Notes"), "!");
  await app.user.fill(box(app, "Bio"), "new");
  await app.user.click(app.getByRole("button", { name: "Reset" }));
  await expect.poll(() => app.getByTestId("notes-changes").textContent).toBe("draft!|draft");
  expect(box(app, "Notes").value).toBe("draft");
  expect(box(app, "Bio").value).toBe("new");
});

test("Enter starts a new line and doesn't submit or validate", async () => {
  const app = mount(basic);
  await app.user.type(box(app, "Message"), "a{Enter}b");
  expect(box(app, "Message").value).toBe("a\nb");
  expect(app.getByTestId("submits").textContent).toBe("0");
});

test("submitShortcut: enter submits, Shift+Enter starts a line; mod+enter the other way round", async () => {
  const app = mount(basic);
  await app.user.type(box(app, "Message"), "required");
  const chat = box(app, "Chat");
  await app.user.type(chat, "hi{Shift>}{Enter}{/Shift}there");
  expect(chat.value).toBe("hi\nthere");
  expect(app.getByTestId("submits").textContent).toBe("0");
  await app.user.keyboard("{Enter}");
  expect(chat.value).toBe("hi\nthere");
  expect(app.getByTestId("submits").textContent).toBe("1");
  const comment = box(app, "Comment");
  await app.user.type(comment, "a{Enter}b");
  expect(comment.value).toBe("a\nb");
  await app.user.keyboard("{Control>}{Enter}{/Control}");
  expect(app.getByTestId("submits").textContent).toBe("2");
  await app.user.keyboard("{Meta>}{Enter}{/Meta}");
  expect(app.getByTestId("submits").textContent).toBe("3");
});

test("a shortcut submit is checked by the browser like the submit button's", async () => {
  const app = mount(basic);
  await app.user.type(box(app, "Chat"), "hi{Enter}");
  expect(app.getByTestId("submits").textContent).toBe("0");
  await expect.poll(() => app.getByTestId("message-error").textContent).toBe("Write a message");
});

test("a shortcut submit runs the field's `validate`, and waits for a disabled submit button and a held key", async () => {
  const app = mount(basic);
  const short = box(app, "Short");
  const sends = () => app.getByTestId("sends").textContent;
  await app.user.type(short, "hi{Enter}");
  expect(app.getByTestId("short-error").textContent).toBe("Too short");
  expect(sends()).toBe("0");
  await app.user.type(short, "!");
  await app.user.click(app.getByText("Toggle sending"));
  await app.user.type(short, "{Enter}");
  expect(sends()).toBe("0");
  await app.user.click(app.getByText("Toggle sending"));
  await app.user.type(short, "{Enter}");
  expect(sends()).toBe("1");
  const enter = (init: KeyboardEventInit) =>
    short.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init }),
    );
  enter({ repeat: true });
  // WebKit's Enter that confirms a composition.
  enter({ keyCode: 229 });
  await frame();
  expect(sends()).toBe("1");
  expect(short.value).toBe("hi!");
});

test("grows with its text in CSS alone", async () => {
  const app = mount(basic);
  const growing = box(app, "Growing");
  const empty = growing.offsetHeight;
  await app.user.fill(growing, "1\n2\n3\n4\n5");
  await frame();
  expect(growing.offsetHeight).toBeGreaterThan(empty);
  await app.user.clear(growing);
  await frame();
  expect(growing.offsetHeight).toBe(empty);
});
