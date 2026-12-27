import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const input = (app: App, name: string) => app.getByLabelText<HTMLInputElement>(name, { selector: "input" });
const button = (app: App, name: string) => app.getByRole<HTMLButtonElement>("button", { name });

test("a native password field, named by its field, with a button that says whether the text is shown", async () => {
  const app = mount(basic);
  const field = input(app, "Password");
  const toggle = button(app, "Show password");
  expect(field.type).toBe("password");
  expect(field.name).toBe("password");
  expect(field.autocomplete).toBe("current-password");
  expect(field.spellcheck).toBe(false);
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(toggle.getAttribute("aria-controls")).toBe(field.id);
  await app.user.click(toggle);
  expect(field.type).toBe("text");
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  expect(app.getByTestId("root").hasAttribute("data-visible")).toBe(true);
  await app.user.click(toggle);
  expect(field.type).toBe("password");
  expect(app.getByTestId("changes").textContent).toBe("shown|hidden");
});

test("pressing the button leaves focus and the caret where they were", async () => {
  const app = mount(basic);
  const field = input(app, "Password");
  await app.user.type(field, "abcdef");
  field.setSelectionRange(2, 4);
  await app.user.click(button(app, "Show password"));
  expect(document.activeElement).toBe(field);
  expect([field.selectionStart, field.selectionEnd]).toEqual([2, 4]);
  await app.user.keyboard("X");
  expect(app.getByTestId("text").textContent).toBe("abXef");
});

test("a submit hides it before the form's handler runs", async () => {
  const app = mount(basic);
  await app.user.type(input(app, "Password"), "secret");
  await app.user.click(button(app, "Show password"));
  await app.user.click(button(app, "Sign in"));
  expect(app.getByTestId("submitted").textContent).toBe("password secret");
  expect(app.getByTestId("changes").textContent).toBe("shown|hidden");
  expect(button(app, "Show password").getAttribute("aria-pressed")).toBe("false");
});

test("an empty required one blocks the submit and shows the field's error", async () => {
  const app = mount(basic);
  await app.user.click(button(app, "Sign in"));
  expect(app.getByTestId("submitted").textContent).toBe("");
  expect(app.getByTestId("error").textContent).toBe("Enter it");
});

test("a reset and leaving the page hide it", async () => {
  const app = mount(basic);
  await app.user.click(button(app, "Show password"));
  await app.user.click(button(app, "Reset"));
  expect(input(app, "Password").type).toBe("password");
  await app.user.click(button(app, "Show password"));
  window.dispatchEvent(new PageTransitionEvent("pagehide"));
  await expect.poll(() => app.getByTestId("changes").textContent).toBe("shown|hidden|shown|hidden");
});

test("controlled: the owner decides whether it shows", async () => {
  const app = mount(basic);
  const key = input(app, "Network key");
  expect(key.type).toBe("text");
  expect(key.autocomplete).toBe("off");
  await app.user.click(button(app, "Show key"));
  expect(key.type).toBe("text");
  await app.user.click(button(app, "Hide it"));
  expect(key.type).toBe("password");
});

test("disabled: the field and its button", () => {
  const app = mount(basic);
  expect(input(app, "Off").disabled).toBe(true);
  expect(button(app, "Show off").disabled).toBe(true);
});

test("Caps Lock shows while the field has focus", async () => {
  const app = mount(basic);
  const field = input(app, "Password");
  const root = app.getByTestId("root");
  field.focus();
  const press = (on: boolean) =>
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "a", modifierCapsLock: on, bubbles: true }));
  press(true);
  await expect.poll(() => root.hasAttribute("data-capslock")).toBe(true);
  press(false);
  await expect.poll(() => root.hasAttribute("data-capslock")).toBe(false);
  press(true);
  field.blur();
  await expect.poll(() => root.hasAttribute("data-capslock")).toBe(false);
});
