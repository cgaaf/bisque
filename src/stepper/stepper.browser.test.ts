import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const button = (app: App, name: string) => app.getByRole<HTMLButtonElement>("button", { name });
const press = (app: App, name: string) => app.user.click(button(app, name));
/** Presses a button that says it is disabled, which the test driver won't. */
const pressAnyway = (app: App, name: string) => button(app, name).click();
const isOut = (app: App, name: string) => button(app, name).getAttribute("aria-disabled") === "true";
const current = (app: App, group: string) =>
  app.getByRole("group", { name: group }).querySelector('[aria-current="step"]')?.textContent;

test("a named group with a list of buttons named by their titles, the first step current", async () => {
  const app = mount(basic);
  await frame();
  const address = button(app, "address");
  expect(address.closest("ol")).not.toBeNull();
  expect(address.closest("li")).toBe(app.getByTestId("item-address"));
  expect(address.getAttribute("aria-current")).toBe("step");
  expect(document.getElementById(address.getAttribute("aria-describedby")!)!.textContent).toBe(
    "Your address",
  );
  const panel = app.getByTestId("panel-address");
  expect(address.getAttribute("aria-controls")).toBe(panel.id);
  expect(app.getByRole("group", { name: "address" })).toBe(panel);
  // The default never counts as a change.
  expect(app.getByTestId("changes").textContent).toBe("");
});

test("Next and Back move a step at a time and stop at the ends, keeping focus", async () => {
  const app = mount(basic);
  expect(isOut(app, "Back")).toBe(true);
  pressAnyway(app, "Back");
  expect(app.getByTestId("changes").textContent).toBe("");
  button(app, "Next").focus();
  await app.user.keyboard("{Enter}{Enter}{Enter}");
  expect(app.getByTestId("changes").textContent).toBe("shipping|payment");
  expect(isOut(app, "Next")).toBe(true);
  expect(document.activeElement).toBe(button(app, "Next"));
  await press(app, "Back");
  expect(current(app, "Checkout")).toContain("shipping");
});

test("each step says whether it is complete, current or ahead", async () => {
  const app = mount(basic);
  await press(app, "Next");
  const states = ["address", "shipping", "payment"].map((name) =>
    ["complete", "current", "upcoming"].filter((state) =>
      app.getByTestId(`item-${name}`).hasAttribute(`data-${state}`),
    ),
  );
  expect(states).toEqual([["complete"], ["current"], ["upcoming"]]);
});

test("only the current panel is in the page, but one that is kept", async () => {
  const app = mount(basic);
  expect(app.getByTestId("panel-shipping").hidden).toBe(true);
  expect(app.queryByTestId("panel-payment")).toBeNull();
  await press(app, "Next");
  expect(app.getByTestId("panel-shipping").hidden).toBe(false);
  expect(app.queryByTestId("panel-address")).toBeNull();
});

test("one Tab stop on the current step; the arrow keys reach every step, choosing none", async () => {
  const app = mount(basic);
  await app.user.tab();
  expect(document.activeElement).toBe(button(app, "address"));
  await app.user.keyboard("{ArrowRight}{ArrowRight}");
  expect(document.activeElement).toBe(button(app, "payment"));
  await app.user.keyboard("{Enter}");
  expect(app.getByTestId("changes").textContent).toBe("");
  await app.user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(button(app, "address"));
  await app.user.keyboard("{End}{ArrowLeft}{Enter}");
  expect(app.getByTestId("changes").textContent).toBe("shipping");
});

test("after Next, the Tab stop is the new current step", async () => {
  const app = mount(basic);
  await press(app, "Next");
  await expect.poll(() => button(app, "shipping").tabIndex).toBe(0);
  expect(button(app, "address").tabIndex).toBe(-1);
});

test("a linear stepper goes back anywhere and forward one step, or past completed and disabled ones", async () => {
  const app = mount(basic);
  await frame();
  expect(isOut(app, "shipping")).toBe(false);
  expect(isOut(app, "payment")).toBe(true);
  // Workspace is completed and Billing disabled, so Invite is in reach of Account; Finish isn't.
  expect(isOut(app, "Billing")).toBe(true);
  expect(isOut(app, "Finish")).toBe(true);
  pressAnyway(app, "Finish");
  expect(current(app, "Setup")).toBe("Account");
  await press(app, "Invite");
  expect(current(app, "Setup")).toBe("Invite");
  await press(app, "Account");
  expect(current(app, "Setup")).toBe("Account");
  await press(app, "Workspace");
  // Next passes over the disabled step.
  await press(app, "Continue");
  expect(current(app, "Setup")).toBe("Invite");
});

test("a step added between others takes its place in the order", async () => {
  const app = mount(basic);
  await press(app, "Toggle theme");
  // Theme isn't completed, so Invite is out of reach again, and Next from Workspace goes to it.
  expect(isOut(app, "Invite")).toBe(true);
  await press(app, "Workspace");
  await press(app, "Continue");
  expect(current(app, "Setup")).toBe("Theme");
  await press(app, "Workspace");
  await press(app, "Toggle theme");
  await press(app, "Continue");
  expect(current(app, "Setup")).toBe("Invite");
});

test("vertical: Up and Down move, and without a loop they stop at the ends", async () => {
  const app = mount(basic);
  button(app, "Account").focus();
  await app.user.keyboard("{ArrowUp}{ArrowRight}");
  expect(document.activeElement).toBe(button(app, "Account"));
  await app.user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(button(app, "Workspace"));
});

test("not linear and controlled: any step but a disabled one, and the owner has the last word", async () => {
  const app = mount(basic);
  await press(app, "Publish");
  expect(app.getByTestId("step").textContent).toBe("publish");
  pressAnyway(app, "Archive");
  await press(app, "Locked");
  expect(current(app, "Post")).toBe("Publish");
});
