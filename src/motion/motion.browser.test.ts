import { expect, test } from "vitest";
import { flush, frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";
import layouts from "./fixtures/layouts.rx";

type App = ReturnType<typeof mount>;
/** What is animating in an element or on it, each with the property it moves. */
const running = (element: Element) =>
  element.getAnimations().map((animation) => {
    const frames = (animation.effect as KeyframeEffect).getKeyframes();
    return Object.keys(frames[0]).find((key) => ["translate", "height", "opacity"].includes(key));
  });
/** The app has changed the document, and what moves has started. */
const changed = () => new Promise((resolve) => setTimeout(resolve));
const type = async (app: App, order: string) => {
  enter(app, order);
  await changed();
};
const enter = (app: App, order: string) => {
  const input = app.getByLabelText<HTMLInputElement>("Order");
  input.value = order;
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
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

test("two changes at once are one way", async () => {
  const app = mount(basic);
  enter(app, "cab");
  enter(app, "cba");
  await changed();
  at(0);
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([2, 52, 102]);
  await finish();
  expect(["a", "b", "c"].map((name) => top(app, name))).toEqual([102, 52, 2]);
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
  await changed();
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

test("one that leaves on its way in goes from how far it had come", async () => {
  const app = mount(basic);
  await type(app, "abxc");
  at(50);
  const x = app.getByTestId("x");
  await type(app, "abc");
  expect(x.hasAttribute("data-entering")).toBe(false);
  at(0);
  expect(Number(getComputedStyle(x).opacity)).toBeCloseTo(0.25);
  at(100);
  expect(Number(getComputedStyle(x).opacity)).toBeCloseTo(0.125);
  await finish();
  expect(names(app)).toBe("abc");
});

test("one that has come in, but is still on its way, has the whole of its exit", async () => {
  const app = mount(basic);
  rows(app).dataset.clipped = "";
  await type(app, "axyzbc");
  const y = app.getByTestId("y");
  y.style.animationDuration = "50ms";
  at(100);
  expect(y.hasAttribute("data-entering")).toBe(true);
  y.style.animationDuration = "";
  await type(app, "axzbc");
  at(100);
  expect(getComputedStyle(y).clipPath).toBe("inset(0px 0px 50%)");
  await finish();
  expect(names(app)).toBe("axzbc");
});

test("the same element can come back, on its way out and later", async () => {
  const app = mount(basic);
  const b = app.getByTestId("b");
  const before = b.outerHTML;
  await type(app, "ac");
  at(100);
  // What the app has changed meanwhile stays.
  b.style.color = "red";
  rows(app).insertBefore(b, app.getByTestId("c"));
  await frame();
  expect(b.style.cssText).toBe("color: red;");
  b.style.color = "";
  expect(b.outerHTML.replace(' style=""', "")).toBe(before);
  expect(top(app, "b")).toBe(52);
  await finish();
  expect(b.isConnected).toBe(true);
  b.remove();
  await type(app, "abc");
  // It also moves on its way out, which mustn't stay on it.
  await type(app, "xac");
  const again = app.getByTestId("b");
  await finish();
  expect(again.isConnected).toBe(false);
  rows(app).append(again);
  expect(again.outerHTML.replace(' style=""', "")).toBe(before);
  expect(running(again)).toEqual([]);
});

test("in containers that are laid out in other ways, all start from where they were seen", async () => {
  const app = mount(layouts);
  const place = (name: string) => {
    const root = app.getByTestId(name).parentElement!.getBoundingClientRect();
    const box = app.getByTestId(name).getBoundingClientRect();
    return [box.x - root.x, box.y - root.y, box.height];
  };
  app.getByTestId("scrolled").scrollTop = 30;
  app.getByText("Next").click();
  await changed();
  at(0);
  expect(place("scrolled-away")).toEqual([0, 10, 40]);
  expect(place("hidden-row")[0]).toBe(0);
  expect(app.getByTestId("hidden-row").hasAttribute("data-entering")).toBe(true);
  expect(place("shifted-row")).toEqual([5, 20, 40]);
  expect(place("below")).toEqual([0, 40, 40]);
  expect(place("clipped")).toEqual([0, 0, 40]);
  expect(place("all-row")).toEqual([0, 40, 40]);
  // Neither of the two takes the other's choice away.
  expect(app.getByTestId<HTMLInputElement>("answer-0").checked).toBe(true);
  expect(app.getByTestId<HTMLInputElement>("answer-1").checked).toBe(true);
  // A row can't leave the columns of its table: it is gone, and the others move.
  expect(app.getByTestId("table").children).toHaveLength(1);
  expect(place("table-row").slice(1)).toEqual([40, 40]);
  at(100);
  expect(place("below")).toEqual([0, 60, 40]);
  // The one around grows by what both have more.
  expect(app.getByTestId("outer").getBoundingClientRect().height).toBe(120);
  // What shrinks to fit is as high as it will be all along, so what is below it is halfway from 20 to 80.
  expect(place("foot")).toEqual([0, 50, 20]);
  at(200);
  await expect.poll(() => app.queryByTestId("endless-row")).toBeNull();
});
