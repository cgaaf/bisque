import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const rows = (app: App) =>
  app
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.dataset.testid);
const bar = (app: App, id: string) => {
  const { style } = app.getByTestId(id);
  return ["start", "size"].map((name) => style.getPropertyValue(`--waterfall-${name}`));
};
const ticks = (app: App) => [...app.getByTestId("axis").children].map((tick) => tick.textContent);

test("each span is a row of a treegrid, with a bar that says its times", () => {
  const app = mount(basic);
  app.getByRole("treegrid", { name: "Requests" });
  expect(rows(app)).toEqual(["page", "style", "script", "icon"]);
  const script = app.getByTestId("script");
  expect(
    ["aria-level", "aria-posinset", "aria-setsize", "aria-expanded"].map((name) => script.getAttribute(name)),
  ).toEqual(["2", "2", "2", "false"]);
  expect(app.getByTestId("style").hasAttribute("aria-expanded")).toBe(false);
  // Counted from the earliest start.
  app.getByRole("gridcell", { name: "Starts at 120 ms, lasts 280 ms" });
  app.getByRole("rowheader", { name: /app.js/ });
});

test("bars, ticks and marks are placed as a share of the range", async () => {
  const app = mount(basic);
  expect(bar(app, "script")).toEqual(["12%", "28%"]);
  expect(ticks(app)).toEqual(["0 ms", "200 ms", "400 ms", "600 ms", "800 ms", "1 sec"]);
  expect(app.getByTestId("mark").style.insetInlineStart).toBe("50%");
  await app.user.click(app.getByRole("button", { name: "zoom" }));
  await frame();
  expect(bar(app, "script")).toEqual(["10%", "90%"]);
  expect(bar(app, "icon")).toEqual(["100%", "0%"]);
  expect(["script", "icon"].map((key) => app.getByTestId(key).hasAttribute("data-outside"))).toEqual([
    false,
    true,
  ]);
  expect(ticks(app)).toEqual(["100 ms", "150 ms", "200 ms", "250 ms", "300 ms"]);
  expect(app.getByTestId("mark").hidden).toBe(true);
});

test("the toggle opens a span without selecting it, and a press on the row selects", async () => {
  const app = mount(basic);
  await app.user.click(app.getByTestId("toggle-script"));
  expect(rows(app)).toEqual(["page", "style", "script", "data", "icon"]);
  expect(app.getByTestId("picked").textContent).toBe("");
  await app.user.click(app.getByRole("gridcell", { name: "data" }));
  expect(app.getByTestId("picked").textContent).toBe("data");
  expect(app.getByTestId("data").getAttribute("aria-selected")).toBe("true");
});

test("one Tab stop, and the tree's keys", async () => {
  const app = mount(basic);
  app.getByTestId("page").focus();
  await app.user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}{ArrowRight}");
  expect(document.activeElement).toBe(app.getByTestId("data"));
  await app.user.keyboard("{Enter}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
  expect(document.activeElement).toBe(app.getByTestId("page"));
  expect(app.getByTestId("picked").textContent).toBe("data");
  await app.user.keyboard("ic");
  expect(document.activeElement).toBe(app.getByTestId("icon"));
  expect(app.getAllByRole("row").filter((row) => row.tabIndex === 0)).toHaveLength(1);
});
