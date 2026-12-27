import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const radio = (app: App, name: string) => app.getByRole<HTMLInputElement>("radio", { name });
const segment = (app: App, name: string) => radio(app, name).closest("label")!;
const sent = (app: App, name: string) => new FormData(app.getByTestId("form") as HTMLFormElement).get(name);

/** How far, in px, the indicator is from covering `name`'s segment exactly. */
async function gap(app: App, indicator: string, name: string): Promise<number> {
  await frame();
  const a = app.getByTestId(indicator).getBoundingClientRect();
  const b = segment(app, name).getBoundingClientRect();
  return Math.max(
    ...(["left", "top", "right", "bottom"] as const).map((side) => Math.abs(a[side] - b[side])),
  );
}

test("a radio group of labelled native radios: a press on a segment checks it", async () => {
  const app = mount(basic);
  const group = app.getByRole("radiogroup", { name: "View" });
  expect(group.getAttribute("aria-orientation")).toBe("horizontal");
  expect(radio(app, "List").checked).toBe(true);
  expect(segment(app, "List").hasAttribute("data-checked")).toBe(true);
  await app.user.click(segment(app, "Grid of things"));
  expect(app.getByTestId("view").textContent).toBe("grid");
  expect(segment(app, "Grid of things").hasAttribute("data-checked")).toBe(true);
  expect(segment(app, "List").hasAttribute("data-checked")).toBe(false);
  expect(sent(app, "view")).toBe("grid");
  segment(app, "Map").click();
  expect(app.getByTestId("view").textContent).toBe("grid");
});

test("the arrow keys check the next segment and skip a disabled one", async () => {
  const app = mount(basic);
  radio(app, "List").focus();
  await app.user.keyboard("{ArrowRight}{ArrowRight}");
  expect(app.getByTestId("view").textContent).toBe("chart");
  expect(document.activeElement).toBe(radio(app, "Chart"));
  await app.user.keyboard("{ArrowUp}");
  expect(app.getByTestId("view").textContent).toBe("grid");
});

test("the indicator covers the checked segment and follows it", async () => {
  const app = mount(basic);
  expect(await gap(app, "view-indicator", "List")).toBeLessThan(0.1);
  await app.user.click(segment(app, "Grid of things"));
  expect(await gap(app, "view-indicator", "Grid of things")).toBeLessThan(0.1);
  // A segment that changes size takes the indicator with it.
  segment(app, "Grid of things").style.paddingInline = "33.3px";
  expect(await gap(app, "view-indicator", "Grid of things")).toBeLessThan(0.1);
});

test("vertical, nothing checked: no indicator until the pointer or a choice gives it a segment", async () => {
  const app = mount(basic);
  const indicator = app.getByTestId("side-indicator");
  expect(app.getByRole("radiogroup", { name: "Side" }).getAttribute("data-orientation")).toBe("vertical");
  expect(indicator.hidden).toBe(true);
  await app.user.hover(segment(app, "Bottom"));
  expect(indicator.hidden).toBe(false);
  expect(await gap(app, "side-indicator", "Bottom")).toBeLessThan(0.1);
  await app.user.click(segment(app, "Top"));
  await app.user.hover(segment(app, "Bottom"));
  expect(await gap(app, "side-indicator", "Bottom")).toBeLessThan(0.1);
  await app.user.hover(app.getByTestId("view"));
  expect(await gap(app, "side-indicator", "Top")).toBeLessThan(0.1);
});

test("in a field: named by its label, submits under its name, and a reset returns to the default", async () => {
  const app = mount(basic);
  expect(app.getByRole("radiogroup", { name: "Theme" })).toBeTruthy();
  await app.user.click(segment(app, "Light"));
  expect(sent(app, "theme")).toBe("light");
  await app.user.click(app.getByRole("button", { name: "Reset" }));
  await expect.poll(() => app.getByTestId("changes").textContent).toBe("light|dark");
  expect(radio(app, "Dark").checked).toBe(true);
});

test("disabled: every segment is, and nothing is submitted", () => {
  const app = mount(basic);
  expect(radio(app, "A").disabled).toBe(true);
  expect(segment(app, "B").hasAttribute("data-disabled")).toBe(true);
  expect(sent(app, "off")).toBeNull();
});
