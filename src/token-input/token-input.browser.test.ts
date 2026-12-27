import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const box = (app: App, name: string) => app.getByRole("textbox", { name });
const text = (app: App, id = "text") => app.getByTestId(id).textContent;
const tokens = (element: HTMLElement) =>
  [...element.querySelectorAll<HTMLElement>("[data-token]")].map(
    ({ dataset, textContent }) => `${dataset.token}:${dataset.value}:${textContent}`,
  );
const toEnd = (element: HTMLElement) => {
  element.focus();
  getSelection()!.selectAllChildren(element);
  getSelection()!.collapseToEnd();
};
const sent = (app: App) => new FormData(app.getByTestId<HTMLFormElement>("form")).get("message");

test("tokens are elements in the text, and the value is text with the tokens written out", async () => {
  const app = mount(basic);
  const prompt = box(app, "Prompt");
  expect(prompt.textContent).toBe("Ask AdaAlan");
  expect(tokens(prompt)).toEqual(["mention:ada:Ada", "mention:alan:Alan"]);
  expect(prompt.getAttribute("aria-multiline")).toBe("true");
  toEnd(prompt);
  await app.user.keyboard(" ok");
  expect(text(app)).toBe("Ask [@Ada](mention:ada)[@Alan](mention:alan) ok");
});

test("the caret passes a token in one press, stops between two, and Backspace deletes one whole", async () => {
  const app = mount(basic);
  const prompt = box(app, "Prompt");
  toEnd(prompt);
  await app.user.keyboard("{ArrowLeft}x");
  expect(text(app)).toBe("Ask [@Ada](mention:ada)x[@Alan](mention:alan)");
  await app.user.keyboard("{Backspace}{Backspace}");
  expect(text(app)).toBe("Ask [@Alan](mention:alan)");
  document.execCommand("undo");
  await expect.poll(() => text(app)).toContain("[@Ada](mention:ada)");
  expect(prompt.querySelector("[data-token]")!.getAttribute("contenteditable")).toBe("false");
});

test("line breaks, and text that looks like a token", async () => {
  const app = mount(basic);
  const prompt = box(app, "Prompt");
  await app.user.click(app.getByText("Clear"));
  expect(prompt.textContent).toBe("");
  expect(prompt.hasAttribute("data-empty")).toBe(true);
  toEnd(prompt);
  await app.user.keyboard("a{Enter}");
  expect(text(app)).toBe("a\n");
  await app.user.keyboard("b");
  expect(text(app)).toBe("a\nb");
  await app.user.click(app.getByText("Clear"));
  toEnd(prompt);
  document.execCommand("insertText", false, "[@a](b:c)");
  await expect.poll(() => text(app)).toBe(String.raw`\[@a](b:c)`);
  expect(tokens(prompt)).toEqual([]);
});

test("a token inserted by the app goes at the caret, and typing goes on after it", async () => {
  const app = mount(basic);
  const prompt = box(app, "Prompt");
  await app.user.click(app.getByText("Clear"));
  await app.user.click(app.getByText("Attach"));
  await expect.poll(() => text(app)).toBe("[@a.ts](file:src/a.ts) ");
  expect(document.activeElement).toBe(prompt);
  await app.user.keyboard("ok");
  expect(text(app)).toBe("[@a.ts](file:src/a.ts) ok");
});

test("copying keeps the tokens, and pasting that text makes them again", async () => {
  const app = mount(basic);
  const prompt = box(app, "Prompt");
  prompt.focus();
  getSelection()!.selectAllChildren(prompt);
  const clipboardData = new DataTransfer();
  const send = (type: string) =>
    prompt.dispatchEvent(new ClipboardEvent(type, { clipboardData, bubbles: true, cancelable: true }));
  send("copy");
  expect(clipboardData.getData("text/plain")).toBe("Ask [@Ada](mention:ada)[@Alan](mention:alan)");
  send("cut");
  await expect.poll(() => text(app)).toBe("");
  send("paste");
  await expect.poll(() => text(app)).toBe("Ask [@Ada](mention:ada)[@Alan](mention:alan)");
  expect(tokens(prompt)).toEqual(["mention:ada:Ada", "mention:alan:Alan"]);
});

test("in a field and a form: named, required, sent, reset, and submitted by Enter", async () => {
  const app = mount(basic);
  const message = box(app, "Message");
  await app.user.click(app.getByText("Message"));
  expect(document.activeElement).toBe(message);
  await app.user.keyboard("{Enter}");
  expect(text(app, "sent")).toBe("0");
  await expect.poll(() => app.queryByTestId("error")?.textContent).toBe("Write a message");
  expect(message.getAttribute("aria-invalid")).toBe("true");
  await app.user.keyboard("Hi{Shift>}{Enter}{/Shift}you");
  expect(sent(app)).toBe("Hi\nyou");
  await app.user.keyboard("{Enter}");
  expect(text(app, "sent")).toBe("1");
  await app.user.click(app.getByText("Reset"));
  await expect.poll(() => message.textContent).toBe("");
});

test("a trigger menu inserts tokens, at the caret", async () => {
  const app = mount(basic);
  const message = box(app, "Message");
  const popup = app.getByTestId("popup");
  message.focus();
  await app.user.keyboard("Hi @gr");
  await expect.poll(() => popup.matches(":popover-open")).toBe(true);
  await frame();
  const [place, corner] = [popup, message].map((element) => element.getBoundingClientRect());
  expect(Math.abs(place.left - corner.left - 3 * 9.6)).toBeLessThan(4);
  await app.user.keyboard("{Enter}");
  await expect.poll(() => sent(app)).toBe("Hi [@Grace Hopper](mention:grace) ");
  expect(text(app, "sent")).toBe("0");
  await app.user.keyboard("see #");
  await expect.poll(() => popup.matches(":popover-open")).toBe(true);
  await app.user.click(app.getByRole("option", { name: "a.ts" }));
  await expect.poll(() => sent(app)).toBe("Hi [@Grace Hopper](mention:grace) see [@a.ts](file:a.ts) ");
  document.execCommand("undo");
  await expect.poll(() => sent(app)).toBe("Hi [@Grace Hopper](mention:grace) see #");
});

test("read-only and disabled", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("Lock"));
  const prompt = box(app, "Prompt");
  expect(prompt.isContentEditable).toBe(false);
  expect(prompt.tabIndex).toBe(0);
  expect(prompt.getAttribute("aria-readonly")).toBe("true");
  const closed = box(app, "Closed");
  expect(closed.isContentEditable).toBe(false);
  expect(closed.tabIndex).toBe(-1);
  expect(tokens(closed)).toEqual(["mention:ada:Ada"]);
});
