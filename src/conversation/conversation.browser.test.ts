import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const press = (app: App, name: string) => app.user.click(app.getByRole("button", { name }));
const view = (app: App) => app.getByRole("log", { name: "Talk", hidden: true });
/** How far a turn is below the top of the view, inside its border and padding. */
const top = (app: App, id: string) =>
  Math.round(app.getByTestId(id).getBoundingClientRect().top - view(app).getBoundingClientRect().top - 13);
const isAtEnd = (app: App) => {
  const { scrollTop, scrollHeight, clientHeight } = view(app);
  return Math.abs(scrollHeight - clientHeight - scrollTop) <= 1;
};
/** The scrolling is over: smooth or not, the place is the same for a few frames. */
const still = async (app: App) => {
  let last = -1;
  for (let same = 0; same < 5; same = view(app).scrollTop === last ? same + 1 : 0) {
    last = view(app).scrollTop;
    // oxlint-disable-next-line no-await-in-loop -- one frame after the other
    await frame();
  }
};
const toEnd = (app: App) => app.getByText<HTMLButtonElement>("To the end");

test("it opens at its end, as a log that the keyboard reaches", async () => {
  const app = mount(basic);
  await still(app);
  expect(isAtEnd(app)).toBe(true);
  expect(toEnd(app).hidden).toBe(true);
  expect(view(app).tabIndex).toBe(0);
  expect(app.getByTestId("b").hasAttribute("data-current")).toBe(false);
});

test("what is asked goes to the top, with room for the reply, which grows without moving anything", async () => {
  const app = mount(basic);
  await still(app);
  await press(app, "ask");
  await expect.poll(() => top(app, "n2")).toBe(0);
  await still(app);
  expect(top(app, "n2")).toBe(0);
  expect(app.getByTestId("n2").hasAttribute("data-current")).toBe(true);
  // The room is there, and nothing more to read.
  expect(toEnd(app).hidden).toBe(true);
  for (let times = 0; times < 4; times += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await press(app, "grow");
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await still(app);
    expect(top(app, "n2")).toBe(0);
  }
  await expect.poll(() => toEnd(app).hidden).toBe(false);
  await app.user.click(toEnd(app));
  await expect.poll(() => isAtEnd(app)).toBe(true);
  await expect.poll(() => toEnd(app).hidden).toBe(true);
  // The button had the focus, and is gone.
  expect(document.activeElement).toBe(view(app));
});

test("what is asked can come in, and what was there doesn't", async () => {
  const app = mount(basic);
  const style = document.createElement("style");
  style.textContent = `[data-current] { transition: opacity 9s; @starting-style { opacity: 0 } }`;
  app.container.append(style);
  await still(app);
  await press(app, "ask");
  expect(app.getByTestId("n2").getAnimations()).toHaveLength(1);
  expect(app.getByTestId("b").getAnimations()).toHaveLength(0);
});

test("a turn that is made again stays where it was", async () => {
  const app = mount(basic);
  await press(app, "ask");
  await expect.poll(() => top(app, "n2")).toBe(0);
  await still(app);
  await press(app, "rename");
  await still(app);
  expect(top(app, "n2_")).toBe(0);
  view(app).scrollTop = 40;
  await press(app, "rename");
  await still(app);
  expect(view(app).scrollTop).toBe(40);
  expect(app.getByTestId("n2__").hasAttribute("data-current")).toBe(true);
  // The first of a conversation too.
  await press(app, "clear");
  await press(app, "ask");
  await press(app, "rename");
  await still(app);
  expect(top(app, "n0_")).toBe(0);
  expect(app.getByTestId("n0_").hasAttribute("data-current")).toBe(true);
});

test("the turn before gives its room back", async () => {
  const app = mount(basic);
  await press(app, "ask");
  await still(app);
  await press(app, "ask");
  await expect.poll(() => top(app, "n3")).toBe(0);
  expect(app.getByTestId("n2").getBoundingClientRect().height).toBe(50);
  expect(app.getByTestId("n3").getBoundingClientRect().height).toBe(200);
});

test("a reader who has scrolled away stays there while the reply grows", async () => {
  const app = mount(basic);
  await press(app, "ask");
  await still(app);
  view(app).scrollTop = 40;
  await still(app);
  await press(app, "grow");
  await still(app);
  expect(view(app).scrollTop).toBe(40);
  expect(toEnd(app).hidden).toBe(false);
});

test("the button is there once a reply grows out of view inside the room it has", async () => {
  const app = mount(basic);
  await press(app, "ask");
  await still(app);
  view(app).scrollTop -= 100;
  await still(app);
  expect(toEnd(app).hidden).toBe(true);
  await press(app, "grow");
  await expect.poll(() => toEnd(app).hidden).toBe(false);
  expect(app.getByTestId("n2").getBoundingClientRect().height).toBe(200);
});

test("a message that changes keeps its element, and what is typed in it", async () => {
  const app = mount(basic);
  const input = app.getByLabelText<HTMLInputElement>("in b");
  await app.user.fill(input, "kept");
  await press(app, "grow");
  expect(app.getByLabelText("in b")).toBe(input);
  expect(input.value).toBe("kept");
});

test("older turns come in above without moving what is read", async () => {
  const app = mount(basic);
  await still(app);
  const before = top(app, "b");
  await press(app, "older");
  await still(app);
  expect(top(app, "b")).toBe(before);
  expect(app.container.querySelector("[data-current]")).toBeNull();
  // Also at the very top, where the browser doesn't hold its place.
  view(app).scrollTop = 0;
  await still(app);
  expect(top(app, "old2")).toBe(0);
  await press(app, "older");
  await still(app);
  expect(top(app, "old2")).toBe(0);
});

test("another conversation opens at its end", async () => {
  const app = mount(basic);
  await press(app, "ask");
  await still(app);
  await press(app, "another");
  await still(app);
  expect(isAtEnd(app)).toBe(true);
  expect(app.container.querySelector("[data-current]")).toBeNull();
  await press(app, "clear");
  await press(app, "ask");
  await still(app);
  expect(top(app, "n0")).toBe(0);
  expect(app.getByTestId("n0").hasAttribute("data-current")).toBe(true);
});

test("a hidden one is in its place once it is shown", async () => {
  const app = mount(basic);
  await still(app);
  await press(app, "show");
  await press(app, "ask");
  await press(app, "rename");
  await press(app, "show");
  await expect.poll(() => top(app, "n2_")).toBe(0);
  await press(app, "show");
  await press(app, "another");
  await press(app, "show");
  await expect.poll(() => isAtEnd(app)).toBe(true);
});

test("busy: screen readers wait for the reply to be done", async () => {
  const app = mount(basic);
  await press(app, "busy");
  expect(view(app).getAttribute("aria-busy")).toBe("true");
  await press(app, "busy");
  expect(view(app).hasAttribute("aria-busy")).toBe(false);
});
