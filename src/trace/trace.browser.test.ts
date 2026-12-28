import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import { server } from "../test/settings-server.ts";
import basic from "./fixtures/basic.rx";
import loaded from "./fixtures/loaded.rx";

type App = ReturnType<typeof mount>;
const press = (app: App, name: string) => app.user.click(app.getByRole("button", { name }));
const details = (app: App, id: string) => app.getByTestId<HTMLDetailsElement>(id);
const line = (app: App, text: string) => app.getByText(text, { exact: false });
const settled = () => new Promise((resolve) => setTimeout(resolve, 60));

test("the details are open while it runs, and closed after that", async () => {
  const app = mount(basic);
  const root = details(app, "reasoning");
  expect(root.open).toBe(true);
  expect(root.getAttribute("data-status")).toBe("running");
  // What waits for the person holds what they are asked.
  await press(app, "waiting");
  await settled();
  expect(root.open).toBe(true);
  await press(app, "done");
  await expect.poll(() => root.open).toBe(false);
  expect(app.getByTestId("line").getAttribute("data-status")).toBe("done");
  await press(app, "running");
  await expect.poll(() => root.open).toBe(true);
  // Nobody pressed it.
  expect(app.getByTestId("opened").textContent).toBe("");
});

test("what the person chose stays", async () => {
  const app = mount(basic);
  const root = details(app, "reasoning");
  await app.user.click(line(app, "Thinking"));
  await expect.poll(() => root.open).toBe(false);
  await press(app, "waiting");
  await press(app, "running");
  await settled();
  expect(root.open).toBe(false);
  await app.user.click(line(app, "Thinking"));
  await expect.poll(() => root.open).toBe(true);
  await press(app, "done");
  await settled();
  expect(root.open).toBe(true);
  expect(app.getByTestId("opened").textContent).toBe("close,open,");
});

test("it isn't closed for a person who is using what is in it", async () => {
  for (const use of [
    (app: App) => app.user.click(app.getByText("Some thoughts")),
    async (app: App) => app.getByLabelText("in thoughts").focus(),
  ]) {
    const app = mount(basic);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await use(app);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await press(app, "done");
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await settled();
    expect(details(app, "reasoning").open).toBe(true);
    app.unmount();
  }
});

test("a finger that scrolls past the details doesn't keep them open", async () => {
  const app = mount(basic);
  const text = app.getByText("Some thoughts");
  const touch = { bubbles: true, pointerType: "touch" };
  text.dispatchEvent(new PointerEvent("pointerdown", touch));
  text.dispatchEvent(new PointerEvent("pointercancel", touch));
  await press(app, "done");
  await expect.poll(() => details(app, "reasoning").open).toBe(false);
});

test("a status that is loaded, and fails", async () => {
  const app = mount(loaded);
  await expect.poll(() => app.queryByTestId("job")?.getAttribute("data-status")).toBe("running");
  expect(details(app, "job").open).toBe(true);
  server.failingLoads = ["status"];
  await press(app, "again");
  await expect.poll(() => app.queryByTestId("job")).toBe(null);
  server.failingLoads = [];
  await press(app, "again");
  await expect.poll(() => app.queryByTestId("job")?.getAttribute("data-status")).toBe("running");
});

test("closed at first, it stays closed while it runs", async () => {
  const app = mount(basic);
  await settled();
  expect(details(app, "shut").open).toBe(false);
});

test("steps are a list, and each says its status in words", async () => {
  const app = mount(basic);
  const steps = app.getByRole("list", { name: "Steps" }).querySelectorAll('[role="listitem"]');
  expect(steps).toHaveLength(3);
  expect(steps[0].textContent).toBe("A step Done");
  expect(steps[2].textContent).toBe("It failed");
  expect(app.getByTestId("step").className).toBe("mine");
  const words = {
    pending: "Not started",
    running: "In progress",
    waiting: "Waiting for you",
    done: "Done",
    failed: "Failed",
    canceled: "Canceled",
  };
  for (const [status, label] of Object.entries(words)) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await press(app, status);
    expect(app.getByTestId("status").textContent).toBe(label);
    expect(app.getByTestId("own").textContent).toBe(label);
    expect(app.getByTestId("step").getAttribute("data-status")).toBe(status);
    // Its details have the status of the step, and what is in them has one of its own.
    expect(details(app, "tool").getAttribute("data-status")).toBe(status);
    expect(details(app, "nested").hasAttribute("data-status")).toBe(false);
  }
});
