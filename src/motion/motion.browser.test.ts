import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
/** What is animating in an element or on it, each with the property it moves. */
const running = (element: Element) =>
  element.getAnimations().map((animation) => {
    const frames = (animation.effect as KeyframeEffect).getKeyframes();
    return Object.keys(frames[0]).find((key) => ["translate", "height", "opacity"].includes(key));
  });
const type = async (app: App, order: string) => {
  const input = app.getByLabelText<HTMLInputElement>("Order");
  input.value = order;
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await Promise.resolve();
};
const rows = (app: App) => app.getByTestId("rows");
const names = (app: App) => [...rows(app).children].map((row) => row.textContent).join("");
const top = (app: App, name: string) =>
  app.getByTestId(name).getBoundingClientRect().top - rows(app).getBoundingClientRect().top;
/** Every animation in the page at one time, so that a test doesn't depend on the clock. */
const at = (time: number) => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = time;
  }
};
const finish = async () => {
  while (document.getAnimations().length > 0) {
    for (const animation of document.getAnimations()) animation.finish();
    // oxlint-disable-next-line no-await-in-loop -- the end of one animation can start another
    await frame();
  }
  await frame();
};

test("children glide from their old places to their new ones, and nothing moves at first", async () => {
  const app = mount(basic);
  expect(document.getAnimations()).toHaveLength(0);
  expect(app.container.querySelector("[data-entering]")).toBeNull();
  await type(app, "cab");
  expect(names(app)).toBe("cab");
  expect(["a", "b", "c"].map((name) => running(app.getByTestId(name)))).toEqual([
    ["translate"],
    ["translate"],
    ["translate"],
  ]);
  at(0);
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([2, 52, 102]);
  at(100);
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([27, 77, 52]);
  await finish();
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([52, 102, 2]);
});

test("a change on the way goes on from where everything is", async () => {
  const app = mount(basic);
  await type(app, "cab");
  at(100);
  await type(app, "abc");
  at(0);
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([27, 77, 52]);
  await type(app, "ab");
  at(100);
  await type(app, "abc");
  expect(rows(app).getBoundingClientRect().height).toBeGreaterThan(94);
  await finish();
  expect(names(app)).toBe("abc");
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([2, 52, 102]);
});

test("what enters is marked while its animation runs, and the height goes along", async () => {
  const app = mount(basic);
  await type(app, "abxc");
  const x = app.getByTestId("x");
  expect(x.hasAttribute("data-entering")).toBe(true);
  expect(running(x)).toEqual(["opacity"]);
  expect(running(app.getByTestId("a"))).toEqual([]);
  expect(running(app.getByTestId("c"))).toEqual(["translate"]);
  at(100);
  expect(rows(app).getBoundingClientRect().height).toBe(169);
  // Rows keep their height in a container that is taller or lower than they need.
  expect(app.getByTestId("a").getBoundingClientRect().height).toBe(40);
  await finish();
  expect(x.hasAttribute("data-entering")).toBe(false);
  expect(rows(app).getBoundingClientRect().height).toBe(194);
});

test("what leaves stays where it was, inert, until its exit has ended", async () => {
  const app = mount(basic);
  const b = app.getByTestId("b");
  await type(app, "ac");
  expect(b.isConnected).toBe(true);
  expect(b.inert).toBe(true);
  expect(b.hasAttribute("data-ending-style")).toBe(true);
  at(0);
  expect(top(app, "b")).toBe(52);
  expect(b.getBoundingClientRect().height).toBe(40);
  expect(top(app, "c")).toBe(102);
  await finish();
  expect(b.isConnected).toBe(false);
  expect(names(app)).toBe("ac");
});

test("an input that leaves isn't the form's any more", async () => {
  const app = mount(basic);
  const form = app.getByTestId<HTMLFormElement>("whole");
  app.getByText("More").click();
  await finish();
  expect([...new FormData(form).keys()]).toEqual(["extra"]);
  app.getByText("More").click();
  await Promise.resolve();
  expect(app.getByTestId("more").isConnected).toBe(true);
  expect([...new FormData(form).keys()]).toEqual([]);
  expect(form.checkValidity()).toBe(true);
  await finish();
  expect(app.queryByTestId("more")).toBeNull();
});

test("nothing moves for another change, which can make the list anew, nor without a duration", async () => {
  const app = mount(basic);
  app.getByText(/Other/).click();
  await expect.poll(() => rows(app).dataset.other).toBe("");
  expect(document.getAnimations()).toHaveLength(0);
  rows(app).style.transitionDuration = "0s";
  const b = app.getByTestId("b");
  await type(app, "xa");
  expect(document.getAnimations()).toHaveLength(0);
  expect(b.isConnected).toBe(false);
  expect(app.container.querySelector("[data-entering]")).toBeNull();
});

test("after any changes at any time, the document is what the app renders", async () => {
  // A fixed seed, so that a failure repeats.
  let seed = 7;
  const random = (below: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const app = mount(basic);
  for (let round = 0; round < 60; round++) {
    let order = "";
    /* oxlint-disable no-await-in-loop -- each change lands while the one before is still on its way */
    for (let change = 0; change <= random(5); change++) {
      order = "abcdefgh"
        .split("")
        .filter(() => random(3) > 0)
        .toSorted(() => random(3) - 1)
        .join("");
      await type(app, order);
      // Where the app put them, whatever is still leaving.
      const there = [...rows(app).children].filter((row) => !row.hasAttribute("data-ending-style"));
      expect(there.map((row) => row.textContent).join("")).toBe(order);
      if (random(2)) at(random(200));
      if (random(4) === 0) await frame();
    }
    await finish();
    /* oxlint-enable no-await-in-loop */
    expect(names(app)).toBe(order);
    expect(order.split("").map((name) => top(app, name))).toEqual(
      order.split("").map((_, index) => 2 + index * 50),
    );
    expect(rows(app).querySelector("[data-entering], [data-ending-style], [inert]")).toBeNull();
  }
});

test("several that enter or leave open and close between their neighbors", async () => {
  const app = mount(basic);
  await type(app, "axyzbc");
  at(100);
  // Each is halfway between where `b` was and its own place, as what is below them is.
  expect(["x", "y", "z", "b"].map((name) => top(app, name))).toEqual([52, 77, 102, 127]);
  await finish();
  await type(app, "abc");
  at(100);
  expect(["x", "y", "z", "b"].map((name) => top(app, name))).toEqual([52, 77, 102, 127]);
  await finish();
  expect(names(app)).toBe("abc");
});

test("what leaves doesn't show its own entrances again", async () => {
  const app = mount(basic);
  await type(app, "abxc");
  await finish();
  const x = app.getByTestId("x");
  const inner = x.appendChild(document.createElement("i"));
  inner.className = "Inner";
  await finish();
  await type(app, "abc");
  expect(x.isConnected).toBe(true);
  expect(running(inner)).toEqual([]);
  await finish();
});

test("a place of its own is added to, and one that leaves waits where it closed", async () => {
  const app = mount(basic);
  const c = app.getByTestId("c");
  c.style.translate = "0 7px";
  await type(app, "ac");
  at(100);
  expect(top(app, "c")).toBe(84);
  await type(app, "xyac");
  await finish();
  // Its exit takes twice as long as the others' way.
  const y = app.getByTestId("y");
  y.style.animationDuration = "400ms";
  await type(app, "ac");
  at(300);
  expect(top(app, "y")).toBe(2);
  await finish();
});
