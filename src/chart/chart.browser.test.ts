import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const box = (element: Element) => element.getBoundingClientRect();
const slider = (app: App) => app.getByRole<HTMLInputElement>("slider", { name: "Library" });
const over = (app: App, x: number) => app.user.hover(app.getByTestId("plot"), { position: { x, y: 60 } });

test("the axis: a line and a number at each round step, and the labels under their share of the plot", async () => {
  const app = mount(basic);
  await frame();
  const plot = box(app.getByTestId("plot"));
  const lines = app.getAllByTestId("grid");
  expect(lines.map((line) => Math.round(plot.bottom - box(line).bottom))).toEqual([0, 67, 133, 200]);
  expect(lines.map((line) => line.hasAttribute("data-zero"))).toEqual([true, false, false, false]);
  expect([...app.getByTestId("y").children].map((each) => each.textContent)).toEqual(["0", "10", "20", "30"]);
  expect([...app.getByTestId("x").children].map((each) => each.textContent)).toEqual(["Mar", "", "May"]);
});

test("a line and an area are stretched over the plot, with a gap for a missing value", async () => {
  const app = mount(basic);
  await frame();
  const line = app.getByTestId("line");
  expect(box(line).width).toBe(300);
  expect(line.querySelector("path")?.getAttribute("d")).toBe(
    "M16.667 66.667L16.667 66.667M83.333 0L83.333 0",
  );
  expect(line.style.getPropertyValue("--chart-color")).toBe("rgb(0, 0, 255)");
  // The dot is on the last value.
  const dot = box(app.getByTestId("dot"));
  const plot = box(app.getByTestId("plot"));
  expect(dot.left + dot.width / 2 - plot.left).toBeCloseTo(250, 0);
  expect(dot.top + dot.height / 2 - plot.top).toBeCloseTo(0, 0);
});

test("a pointer reads the label it is over, on the side with room, until it leaves", async () => {
  const app = mount(basic);
  await frame();
  expect(app.queryByTestId("tooltip")).toBeNull();
  await over(app, 40);
  expect(app.getByTestId("tooltip").textContent).toBe("MarVisits 10Loans 5");
  expect(app.getByTestId("tooltip").getAttribute("data-side")).toBe("right");
  await over(app, 260);
  expect(app.getByTestId("tooltip").textContent).toBe("MayVisits 30Loans 10");
  expect(app.getByTestId("tooltip").getAttribute("data-side")).toBe("left");
  const cursor = box(app.getByTestId("cursor"));
  expect(cursor.left - box(app.getByTestId("plot")).left).toBeCloseTo(200, 0);
  expect(cursor.width).toBeCloseTo(100, 0);
  await over(app, 150);
  expect(app.getByTestId("tooltip").textContent).toBe("AprVisits –Loans 15");
  expect(app.queryByTestId("dot")).toBeNull();
  await app.user.hover(app.getByText("More"));
  expect(app.queryByTestId("tooltip")).toBeNull();
});

test("the arrow keys go from label to label, and each one's values are its spoken value", async () => {
  const app = mount(basic);
  slider(app).focus();
  await frame();
  expect(slider(app).getAttribute("aria-valuetext")).toBe("May: Visits 30, Loans 10");
  expect(app.getByTestId("tooltip").textContent).toContain("May");
  await app.user.keyboard("{ArrowLeft}");
  expect(slider(app).getAttribute("aria-valuetext")).toBe("Apr: Visits no value, Loans 15");
  await app.user.keyboard("{Home}");
  expect(app.getByTestId("tooltip").textContent).toContain("Mar");
  slider(app).blur();
  await frame();
  expect(app.queryByTestId("tooltip")).toBeNull();
});

test("what the keyboard reads comes back after the pointer, and stays within shorter data", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("More"));
  slider(app).focus();
  await app.user.keyboard("{ArrowLeft}");
  expect(app.getByTestId("tooltip").textContent).toContain("May");
  await over(app, 40);
  expect(app.getByTestId("tooltip").textContent).toContain("Mar");
  await app.user.hover(app.getByText("More"));
  expect(app.getByTestId("tooltip").textContent).toContain("May");
  // With the pointer resting on the plot, a key still moves on.
  await over(app, 40);
  await app.user.keyboard("{End}");
  expect(app.getByTestId("tooltip").textContent).toContain("Jun");
  app.getByText("More").click();
  await frame();
  expect(slider(app).getAttribute("aria-valuetext")).toBe("May: Visits 30, Loans 10");
  expect(app.getByTestId("tooltip").textContent).toContain("May");
});

test("new data: the axis, the line and the slider follow; without any there is nothing to read", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("More"));
  expect([...app.getByTestId("y").children].map((each) => each.textContent)).toEqual([
    "0",
    "20",
    "40",
    "60",
    "80",
  ]);
  expect([...app.getByTestId("x").children].map((each) => each.textContent)).toEqual(["", "Apr", "", "Jun"]);
  expect(slider(app).max).toBe("3");
  expect(slider(app).value).toBe("3");
  slider(app).focus();
  await app.user.keyboard("{End}");
  expect(app.getByTestId("tooltip").textContent).toContain("Jun");
  await app.user.click(app.getByText("More"));
  expect(app.queryByTestId("tooltip")).toBeNull();
  expect(slider(app).value).toBe("2");
  await app.user.click(app.getByText("Empty"));
  expect(app.queryByRole("slider", { name: "Library" })).toBeNull();
  await over(app, 40);
  expect(app.queryByTestId("tooltip")).toBeNull();
});

test("columns: stacked away from 0, or side by side", async () => {
  const app = mount(basic);
  await frame();
  // The axis runs from -20 to 40, so 10 is a sixth of 100 px.
  const [first, second] = app.getAllByTestId("stack");
  const plot = box(first.parentElement!);
  const bars = (column: HTMLElement) =>
    [...column.children].map((bar) => [
      Math.round((plot.bottom - box(bar).bottom) * 0.6) - 20,
      Math.round((plot.bottom - box(bar).top) * 0.6) - 20,
    ]);
  expect(bars(first)).toEqual([
    [0, 30],
    [-10, 0],
    [30, 40],
  ]);
  expect(bars(second)).toEqual([
    [0, 10],
    [-20, 0],
  ]);
  expect([...first.children].map((bar) => bar.hasAttribute("data-outer"))).toEqual([false, true, true]);
  expect(box(second).left - box(first).left).toBeCloseTo(100, 0);
  const [whole, partial] = app.getAllByTestId("beside");
  const beside = [...whole.children].map(box);
  expect(beside.map(({ height }) => Math.round(height))).toEqual([100, 50]);
  expect(beside[1].left).toBeCloseTo(beside[0].right, 0);
  // A missing value leaves its place empty.
  const kept = box(partial.children[1]);
  expect(kept.width).toBeCloseTo(beside[1].width, 0);
  expect(kept.left - beside[1].left).toBeCloseTo(100, 0);
});

test("the table has a row for each label and a column for each series", () => {
  const app = mount(basic);
  const rows = app.getByRole("table", { name: "Library" }).querySelectorAll("tr");
  expect([...rows].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
    ["", "Visits", "Loans"],
    ["Mar", "10", "5"],
    ["Apr", "–", "15"],
    ["May", "30", "10"],
  ]);
});
