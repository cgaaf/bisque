import { within } from "@testing-library/dom";
import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const message = (app: App) => app.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const shown = (app: App, popup = "popup") => app.getByTestId(popup).matches(":popover-open");
const options = (app: App, popup = "popup") =>
  within(app.getByTestId(popup))
    .queryAllByRole("option")
    .map((option) => option.getAttribute("data-value"));
const highlighted = (app: App, popup = "popup") =>
  app.getByTestId(popup).querySelector("[data-highlighted]")?.getAttribute("data-value");
const text = (app: App, id: string) => app.getByTestId(id).textContent;

test("a trigger opens the menu at its place, and typing narrows it", async () => {
  const app = mount(basic);
  const field = message(app);
  expect(app.getByTestId("popup").textContent).toBe("");
  await app.user.type(field, "Hi @");
  await expect.poll(() => shown(app)).toBe(true);
  expect(options(app)).toEqual(["ada", "alan", "grace", "all"]);
  expect(highlighted(app)).toBe("ada");
  expect(field.getAttribute("aria-controls")).toBe(app.getByRole("listbox", { name: "People" }).id);
  // Told only once someone moves it: it would talk over what they type.
  expect(field.hasAttribute("aria-activedescendant")).toBe(false);
  expect(text(app, "status")).toBe("4 suggestions");
  await frame();
  const [box, popup] = [field, app.getByTestId("popup")].map((element) => element.getBoundingClientRect());
  const style = getComputedStyle(field);
  const letter = 16 * 0.6;
  // Three characters into the first line, and under it.
  expect(
    Math.abs(popup.left - (box.left + Number.parseFloat(style.paddingLeft) + 1 + 3 * letter)),
  ).toBeLessThan(3);
  expect(popup.top - box.top).toBeGreaterThan(18);
  expect(popup.top - box.top).toBeLessThan(30);
  await app.user.keyboard("nav");
  expect(options(app)).toEqual(["grace"]);
  await app.user.keyboard("x");
  await expect.poll(() => shown(app)).toBe(false);
  expect(document.activeElement).toBe(field);
});

test("Enter and Tab insert, and undo takes it back; Enter submits only without the menu", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "Hi @gra");
  await expect.poll(() => shown(app)).toBe(true);
  await app.user.keyboard("{Enter}");
  expect(field.value).toBe("Hi @Grace Hopper ");
  expect(text(app, "text")).toBe("Hi @Grace Hopper ");
  await expect.poll(() => shown(app)).toBe(false);
  expect(text(app, "sent")).toBe("0");
  await app.user.keyboard("and @ada lo{Tab}");
  expect(field.value).toBe("Hi @Grace Hopper and @Ada Lovelace ");
  expect(document.activeElement).toBe(field);
  await expect.poll(() => text(app, "inserted")).toBe("@:grace|@:ada");
  await app.user.keyboard("ok{Enter}");
  expect(text(app, "sent")).toBe("1");
  field.setSelectionRange(field.value.length, field.value.length);
  document.execCommand("undo");
  document.execCommand("undo");
  expect(field.value).not.toContain("Lovelace");
});

test("a press inserts too, with a text of its own; a disabled one doesn't", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "@");
  await expect.poll(() => shown(app)).toBe(true);
  app.getByRole("option", { name: "Alan Turing" }).click();
  expect(field.value).toBe("@");
  await app.user.click(app.getByRole("option", { name: "Everyone" }));
  expect(field.value).toBe("everyone, ");
  expect(document.activeElement).toBe(field);
  expect(text(app, "clicks")).toBe("1");
});

test("the arrow keys move the highlight, and it starts over the next time", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "@");
  await expect.poll(() => shown(app)).toBe(true);
  await app.user.keyboard("{ArrowDown}");
  expect(highlighted(app)).toBe("grace");
  const active = () => document.getElementById(field.getAttribute("aria-activedescendant") ?? "");
  expect(active()?.getAttribute("data-value")).toBe("grace");
  await app.user.keyboard("{Enter}@");
  await expect.poll(() => highlighted(app)).toBe("ada");
  expect(active()).toBeNull();
});

test("each trigger has its list and its place in the text", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "/a");
  await expect.poll(() => shown(app)).toBe(true);
  expect(options(app)).toEqual(["date", "away"]);
  await app.user.keyboard("w{Enter}");
  expect(field.value).toBe("");
  await app.user.keyboard("a /");
  await frame();
  expect(shown(app)).toBe(false);
  await app.user.keyboard("@");
  await frame();
  expect(shown(app)).toBe(false);
  await app.user.keyboard(" @");
  await expect.poll(() => shown(app)).toBe(true);
  expect(options(app)).toEqual(["ada", "alan", "grace", "all"]);
  expect(text(app, "matches")).toBe("/|/a|/aw|closed|@");
});

test("Escape, leaving the field or moving the caret closes it, and it stays closed", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "@a");
  await expect.poll(() => shown(app)).toBe(true);
  await app.user.keyboard("{Escape}d");
  await frame();
  expect(shown(app)).toBe(false);
  await app.user.keyboard(" @");
  await expect.poll(() => shown(app)).toBe(true);
  await app.user.keyboard("{ArrowLeft}{ArrowLeft}");
  await expect.poll(() => shown(app)).toBe(false);
  await app.user.keyboard("{ArrowRight}{ArrowRight}");
  await frame();
  expect(shown(app)).toBe(false);
  await app.user.keyboard("a");
  await expect.poll(() => shown(app)).toBe(true);
  field.blur();
  await expect.poll(() => shown(app)).toBe(false);
});

test("a button types the trigger at the caret", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "Ask");
  await app.user.click(app.getByRole("button", { name: "Mention" }));
  expect(field.value).toBe("Ask @");
  expect(document.activeElement).toBe(field);
  await expect.poll(() => shown(app)).toBe(true);
});

test("in one line: a combobox, with no highlight until an arrow key, and what shows for no match", async () => {
  const app = mount(basic);
  const field = app.getByRole<HTMLInputElement>("combobox", { name: "Task" });
  expect(field.getAttribute("aria-expanded")).toBe("false");
  await app.user.type(field, "#");
  await expect.poll(() => shown(app, "tags")).toBe(true);
  expect(field.getAttribute("aria-expanded")).toBe("true");
  expect(highlighted(app, "tags")).toBeUndefined();
  await app.user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(field.value).toBe("Fix #docs ");
  await app.user.keyboard("#zz");
  await expect.poll(() => text(app, "empty")).toBe("No tags");
  expect(shown(app, "tags")).toBe(true);
});

test("an item that opens a dialog changes the text first", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "/un{Enter}");
  const until = await app.findByRole<HTMLInputElement>("textbox", { name: "Until" });
  await expect.poll(() => document.activeElement).toBe(until);
  expect(field.value).toBe("");
  expect(until.value).toBe("noon");
  await expect.poll(() => text(app, "text")).toBe("");
});

test("a name of more words doesn't open the menu again once a later trigger is gone", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "@gra{Enter}");
  await expect.poll(() => field.value).toBe("@Grace Hopper ");
  await app.user.keyboard("@");
  await expect.poll(() => shown(app)).toBe(true);
  await app.user.keyboard("{Backspace}");
  await frame();
  expect(shown(app)).toBe(false);
  await app.user.keyboard("{Enter}");
  expect(text(app, "sent")).toBe("1");
  // One that is still being typed does.
  await app.user.keyboard("@ada l");
  field.blur();
  await expect.poll(() => shown(app)).toBe(false);
  field.focus();
  await app.user.keyboard("o");
  await expect.poll(() => shown(app)).toBe(true);
});

test("a button types after what is selected", async () => {
  const app = mount(basic);
  const field = message(app);
  await app.user.type(field, "foobar");
  field.setSelectionRange(3, 6);
  await app.user.click(app.getByRole("button", { name: "Mention" }));
  expect(field.value).toBe("foobar @");
  await expect.poll(() => shown(app)).toBe(true);
});
