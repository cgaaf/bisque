import { within } from "@testing-library/dom";
import { expect, test } from "vitest";
import { frame, mount as mountFixture } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mountFixture>;
async function mount(): Promise<App> {
  const app = mountFixture(basic);
  await frame();
  return app;
}
const field = (app: App) => app.getByRole<HTMLInputElement>("combobox", { name: "Search actions" });
const list = (app: App) => app.getByRole("listbox", { name: "Search actions" });
const shown = (app: App) =>
  within(list(app))
    .queryAllByRole("option")
    .map((option) => option.getAttribute("data-value"));
/** The highlighted command, as the field names it and as it is marked. */
const highlighted = (app: App) => {
  const option = document.getElementById(field(app).getAttribute("aria-activedescendant") ?? "");
  const marked = list(app).querySelectorAll("[data-highlighted], [aria-selected=true]");
  return marked.length === (option ? 1 : 0) && (!option || marked[0] === option)
    ? (option?.getAttribute("data-value") ?? "none")
    : "disagree";
};
const text = (app: App, id: string) => app.getByTestId(id).textContent;

test("a combobox over a list that is always open, with the first command highlighted", async () => {
  const app = await mount();
  expect(field(app).getAttribute("aria-expanded")).toBe("true");
  expect(field(app).getAttribute("aria-controls")).toBe(list(app).id);
  expect(shown(app)).toEqual(["new-file", "open", "save", "emoji", "theme"]);
  expect(highlighted(app)).toBe("new-file");
  expect(text(app, "count")).toBe("5");
  expect(app.getByRole("group", { name: "Files" })).toBe(app.getByTestId("files"));
});

test("typing filters, hides empty groups and highlights the best match", async () => {
  const app = await mount();
  await app.user.type(field(app), "ex");
  // Letters in order: none of the first page has them until Extra is there.
  expect(shown(app)).toEqual([]);
  expect(text(app, "empty")).toBe("Nothing found");
  await app.user.fill(field(app), "FI");
  expect(shown(app)).toEqual(["new-file", "open"]);
  expect(highlighted(app)).toBe("new-file");
  expect(app.getByTestId("other").checkVisibility()).toBe(false);
  expect(app.getByTestId("line").checkVisibility()).toBe(false);
  expect(text(app, "empty")).toBe("");
  // A keyword finds it, and an app's `display` doesn't show what is hidden.
  await app.user.fill(field(app), "smil");
  expect(shown(app)).toEqual(["emoji"]);
  await app.user.fill(field(app), "save");
  expect(app.getByText("Insert emoji").checkVisibility()).toBe(false);
  await app.user.clear(field(app));
  expect(shown(app)).toHaveLength(5);
});

test("the matched letters are marked, together or apart", async () => {
  const app = await mount();
  await app.user.type(field(app), "nwf");
  const marks = [...CSS.highlights.get("bisque-match")!].map((range) => (range as Range).toString());
  expect(marks).toEqual(["N", "w", "f"]);
  await app.user.clear(field(app));
  expect(CSS.highlights.get("bisque-match")!.size).toBe(0);
});

test("the arrow keys move the highlight past a disabled command and around the ends", async () => {
  const app = await mount();
  field(app).focus();
  await app.user.keyboard("{ArrowDown}");
  expect(highlighted(app)).toBe("save");
  expect(text(app, "highlight")).toBe("save");
  await app.user.keyboard("{ArrowUp}{ArrowUp}");
  expect(highlighted(app)).toBe("theme");
  expect(document.activeElement).toBe(field(app));
});

test("Enter and a press run a command, and not a disabled or a pending one", async () => {
  const app = await mount();
  await app.user.type(field(app), "sav{Enter}");
  await expect.poll(() => text(app, "ran")).toBe("save");
  expect(text(app, "clicks")).toBe("1");
  await app.user.clear(field(app));
  await app.user.click(app.getByText("Insert emoji"));
  await expect.poll(() => text(app, "ran")).toBe("save|emoji");
  expect(document.activeElement).toBe(field(app));
  app.getByText("Open recent file").click();
  await app.user.click(app.getByText("Pending"));
  const save = app.getByText("Save");
  expect(save.getAttribute("aria-busy")).toBe("true");
  save.click();
  await frame();
  expect(text(app, "ran")).toBe("save|emoji");
  expect(text(app, "clicks")).toBe("1");
});

test("the best match is scrolled into view while someone searches", async () => {
  const app = await mount();
  list(app).style.cssText = "height: 30px; overflow: auto";
  await app.user.type(field(app), "e");
  await app.user.fill(field(app), "th");
  await app.user.clear(field(app));
  field(app).focus();
  await app.user.keyboard("{ArrowUp}");
  expect(highlighted(app)).toBe("theme");
  expect(list(app).scrollTop).toBeGreaterThan(0);
  await app.user.fill(field(app), "e");
  await frame();
  const option = document.getElementById(field(app).getAttribute("aria-activedescendant")!)!;
  const [inner, outer] = [option.getBoundingClientRect(), list(app).getBoundingClientRect()];
  expect(inner.top).toBeGreaterThanOrEqual(outer.top - 1);
  expect(inner.bottom).toBeLessThanOrEqual(outer.bottom + 1);
});

test("a page opens with its own search; Backspace or Escape goes back to the one before", async () => {
  const app = await mount();
  await app.user.type(field(app), "theme{Enter}");
  expect(text(app, "page")).toBe("themes");
  expect(field(app).value).toBe("");
  expect(shown(app)).toEqual(["light", "dark"]);
  await expect.poll(() => highlighted(app)).toBe("light");
  await app.user.keyboard("da");
  expect(shown(app)).toEqual(["dark"]);
  await app.user.keyboard("{Escape}");
  expect(shown(app)).toEqual(["light", "dark"]);
  // Held to clear a search, it doesn't leave the page as well.
  field(app).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Backspace", repeat: true, bubbles: true, cancelable: true }),
  );
  await frame();
  expect(text(app, "page")).toBe("themes");
  await app.user.keyboard("{Backspace}");
  expect(text(app, "page")).toBe("first");
  expect(field(app).value).toBe("theme");
  await expect.poll(() => highlighted(app)).toBe("theme");
  expect(text(app, "ran")).toBe("");
});

test("a shortcut runs its command, also while a search or another page hides it", async () => {
  const app = await mount();
  const mod = /mac/i.test(navigator.platform) ? "Meta" : "Control";
  const item = app.getByRole("option", { name: "New file" });
  expect(item.getAttribute("aria-keyshortcuts")).toBe(`${mod}+J`);
  expect(item.querySelector("kbd")!.textContent).toMatch(/J/);
  await app.user.type(field(app), "save");
  await app.user.keyboard(`{${mod}>}j{/${mod}}`);
  await app.user.keyboard(`{${mod}>}{Shift>}u{/Shift}{/${mod}}`);
  await expect.poll(() => text(app, "ran")).toBe("new-file|dark");
});

test("a command added while the field has text shows when it matches", async () => {
  const app = await mount();
  await app.user.type(field(app), "ext");
  await app.user.click(app.getByText("More"));
  await expect.poll(() => shown(app)).toEqual(["extra"]);
  expect(highlighted(app)).toBe("extra");
  await app.user.click(app.getByText("More"));
  await expect.poll(() => highlighted(app)).toBe("none");
  expect(text(app, "count")).toBe("0");
});
