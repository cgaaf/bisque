import { expect, test } from "vitest";
import { matchesShortcut, shortcutAria, shortcutText } from "../internal/impl/shortcut.ts";
import { mount } from "../test/browser.ts";
import shortcut from "./fixtures/shortcut.rx";

// The tests run on Linux and on a Mac.
const apple = /mac/i.test(navigator.platform);
const MOD = apple ? "Meta" : "Control";
const press = (key: string, init: KeyboardEventInit = {}) =>
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, composed: true, ...init }),
  );
const key = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);
/** The text without the isolate around it. */
const text = (keys: string) => shortcutText(keys).slice(1, -1);
const mod = (init: KeyboardEventInit = {}): KeyboardEventInit => ({
  ...init,
  [apple ? "metaKey" : "ctrlKey"]: true,
});

test("a shortcut matches its own modifiers and no others", () => {
  const names = ["ctrl", "alt", "shift", "meta"] as const;
  const sets = Array.from({ length: 16 }, (_, bits) => names.filter((_name, index) => (bits >> index) & 1));
  for (const wanted of sets)
    for (const held of sets) {
      const event = new KeyboardEvent("keydown", {
        key: held.includes("shift") ? "K" : "k",
        ctrlKey: held.includes("ctrl"),
        altKey: held.includes("alt"),
        shiftKey: held.includes("shift"),
        metaKey: held.includes("meta"),
      });
      expect(
        matchesShortcut(event, [...wanted, "k"].join("+")),
        `${held.join("+")} for ${wanted.join("+")}`,
      ).toBe(wanted === held);
    }
});

test("a key is known by its character, else by its place", () => {
  expect(matchesShortcut(key({ key: "?", shiftKey: true }), "?")).toBe(true);
  expect(matchesShortcut(key({ key: "+", ctrlKey: true, shiftKey: true }), "ctrl+plus")).toBe(true);
  // A Cyrillic keyboard, and Option on a Mac.
  expect(matchesShortcut(key({ key: "л", code: "KeyK", ctrlKey: true }), "ctrl+k")).toBe(true);
  expect(matchesShortcut(key({ key: "˚", code: "KeyK", altKey: true }), "alt+k")).toBe(true);
  // A Dvorak keyboard types `t` where QWERTY has `k`.
  expect(matchesShortcut(key({ key: "t", code: "KeyK", ctrlKey: true }), "ctrl+k")).toBe(false);
  // Shift with a digit, and a French keyboard, where the key of 1 types `&`.
  expect(matchesShortcut(key({ key: "!", code: "Digit1", shiftKey: true }), "shift+1")).toBe(true);
  expect(matchesShortcut(key({ key: "!", code: "Digit1", shiftKey: true }), "1")).toBe(false);
  expect(matchesShortcut(key({ key: "&", code: "Digit1", ctrlKey: true }), "ctrl+1")).toBe(true);
  expect(matchesShortcut(key({ key: "1", code: "Numpad1" }), "1")).toBe(true);
  expect(matchesShortcut(key({ key: " " }), "space")).toBe(true);
  expect(matchesShortcut(key({ key: " ", shiftKey: true }), "space")).toBe(false);
  expect(matchesShortcut(key({ key: "ArrowUp" }), "up")).toBe(true);
});

test("the keys as text and for assistive technology", () => {
  expect(text("mod+shift+k")).toBe(apple ? "⇧⌘K" : "Ctrl+Shift+K");
  expect(text("mod+shift+z mod+y")).toBe(apple ? "⇧⌘Z" : "Ctrl+Shift+Z");
  expect(text("esc")).toBe("Esc");
  expect(text("alt+up")).toBe(apple ? "⌥↑" : "Alt+↑");
  expect(shortcutAria("mod+shift+z mod+y")).toBe(`${apple ? "Shift+Meta" : "Control+Shift"}+Z ${MOD}+Y`);
  expect(shortcutAria("down")).toBe("ArrowDown");
  expect(shortcutAria("ctrl+plus")).toBe("Control+Plus");
});

test("runs once per press, unless it repeats, and only while registered", async () => {
  const app = mount(shortcut);
  const log = () => app.getByTestId("log").textContent;
  await app.user.keyboard(`{${MOD}>}s{/${MOD}}`);
  press("n");
  press("n", { repeat: true });
  press("j", { repeat: true });
  press("?", { shiftKey: true });
  await expect.poll(log).toBe("save|new|down|help");
  await app.user.click(app.getByText("Toggle"));
  press("?", { shiftKey: true });
  press("y", mod());
  await expect.poll(log).toBe("save|new|down|help|redo");
  await app.user.click(app.getByText("List"));
  expect(app.getByTestId("help").textContent).toBe("Save|Redo");
  expect(app.getByText("Save", { selector: "button" }).getAttribute("aria-keyshortcuts")).toBe(`${MOD}+S`);
});

test("in a field only the ones that may; Enter and Space stay a button's", async () => {
  const app = mount(shortcut);
  const log = () => app.getByTestId("log").textContent;
  app.getByLabelText("Name").focus();
  press("n");
  press("Enter");
  press("y", mod());
  press("s", mod());
  press("Escape");
  await expect.poll(log).toBe("save|escape");
  app.getByText("Save", { selector: "button" }).focus();
  press("Enter");
  press("n");
  await expect.poll(log).toBe("save|escape|new");
});

test("one `within` an element goes before the page's while focus is there", async () => {
  const app = mount(shortcut);
  app.getByLabelText("Note").focus();
  press("s", mod());
  app.getByLabelText("Name").focus();
  press("s", mod());
  await expect.poll(() => app.getByTestId("log").textContent).toBe("inner|save");
});

test("the page's shortcuts rest while a modal dialog is open", async () => {
  const app = mount(shortcut);
  await app.user.click(app.getByText("Open"));
  press("n");
  press("s", mod());
  await app.user.keyboard("{Escape}");
  await expect.poll(() => document.querySelector("dialog:modal")).toBeNull();
  press("n");
  await expect.poll(() => app.getByTestId("log").textContent).toBe("new");
});

test("a held shortcut keeps the browser's own from running, also under the dialog it opened", async () => {
  const app = mount(shortcut);
  // `dispatchEvent` says whether the browser may act on the key.
  expect(press("s", mod({ code: "KeyS", repeat: true }))).toBe(true);
  expect(press("s", mod({ code: "KeyS" }))).toBe(false);
  expect(press("s", mod({ code: "KeyS", repeat: true }))).toBe(false);
  app.getByText("Open").click();
  await expect.poll(() => document.querySelector("dialog:modal")).not.toBeNull();
  expect(press("s", mod({ code: "KeyS", repeat: true }))).toBe(false);
  expect(press("s", mod({ code: "KeyS" }))).toBe(true);
  expect(app.getByTestId("log").textContent).toBe("save");
});

test("the character that was typed goes before the place of its key", async () => {
  const app = mount(shortcut);
  // A French keyboard.
  press("-", mod({ code: "Digit6" }));
  press("§", mod({ code: "Digit6" }));
  await expect.poll(() => app.getByTestId("log").textContent).toBe("out|six");
});

test("in the dialog on top its own shortcuts run, whatever is open beneath it", async () => {
  const app = mount(shortcut);
  // Opened first, but later in the page: the order of the page doesn't say which is on top.
  await app.user.click(app.getByText("Beneath", { selector: "button" }));
  app.getByText("Open").click();
  await expect.poll(() => document.querySelectorAll("dialog:modal").length).toBe(2);
  await expect
    .poll(() => {
      press("d", mod());
      return app.getByTestId("log").textContent;
    })
    .toMatch(/^dialog/);
});

test("autofill's key events, which are plain events, are left alone", () => {
  mount(shortcut);
  let failure: unknown;
  const failed = (event: ErrorEvent) => (failure = event.error);
  window.addEventListener("error", failed);
  document.body.dispatchEvent(new Event("keydown", { bubbles: true }));
  window.removeEventListener("error", failed);
  expect(failure).toBeUndefined();
});
