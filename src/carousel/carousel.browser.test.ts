import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const press = (app: App, name: string) => app.user.click(app.getByRole("button", { name }));
const viewport = (app: App) => app.getByTestId("viewport");
const log = (app: App) => app.getByTestId("log").textContent;
const status = (app: App) => app.getByTestId("status").textContent;
/** Which slide is at the viewport's start. */
const showing = (app: App) => {
  const { left, top } = viewport(app).getBoundingClientRect();
  return ["a", "b", "c", "d", "e"].find((id) => {
    const box = app.queryByTestId(id)?.getBoundingClientRect();
    return box !== undefined && Math.abs(box.left - left) < 2 && Math.abs(box.top - top) < 2;
  });
};
const shows = (app: App, slide: string) => expect.poll(() => showing(app), { timeout: 3000 }).toBe(slide);
const ready = async (app: App) => {
  await expect.poll(() => status(app)).not.toBe("");
  await frame();
};
/** What a swipe does: it scrolls, and a snap lands it. */
const swipe = (app: App, by: number) => viewport(app).scrollBy({ left: by, behavior: "smooth" });

test("its buttons go a page at a time, and stay focusable at the end", async () => {
  const app = mount(basic);
  await ready(app);
  expect(status(app)).toBe("1 / 5");
  const previous = app.getByRole("button", { name: "Previous slide" });
  expect(previous.getAttribute("aria-disabled")).toBe("true");
  await press(app, "Next slide");
  await press(app, "Next slide");
  await shows(app, "c");
  expect(log(app)).toBe("2 3");
  expect(app.getByRole("group", { name: "3 of 5" })).toBe(app.getByTestId("c"));
  expect(app.getByTestId("c").dataset.current).toBe("");
  await press(app, "Page 5");
  await shows(app, "e");
  const next = app.getByRole("button", { name: "Next slide" });
  expect(next.getAttribute("aria-disabled")).toBe("true");
  await app.user.click(next, { force: true });
  // Where it went on the way isn't told: only where it was sent.
  expect(log(app)).toBe("2 3 5");
  expect(app.getByRole("button", { name: "Page 5" }).getAttribute("aria-current")).toBe("true");
});

test("scrolling it changes the page", async () => {
  const app = mount(basic);
  await ready(app);
  swipe(app, 290);
  await shows(app, "b");
  await expect.poll(() => status(app)).toBe("2 / 5");
  expect(log(app)).toBe("2");
});

test("tabbing to a link in a slide out of view brings the slide, and its page", async () => {
  const app = mount(basic);
  await ready(app);
  app.getByRole("link", { name: "link b" }).focus();
  await shows(app, "b");
  await expect.poll(() => status(app)).toBe("2 / 5");
});

test("the arrow keys, Home and End page it", async () => {
  const app = mount(basic);
  await ready(app);
  viewport(app).focus();
  await app.user.keyboard("{ArrowRight}");
  await shows(app, "b");
  await app.user.keyboard("{End}");
  await shows(app, "e");
  await app.user.keyboard("{ArrowRight}{ArrowLeft}");
  await shows(app, "d");
  await app.user.keyboard("{Home}");
  await shows(app, "a");
  expect(log(app)).toBe("2 5 4 1");
});

test("vertically, it scrolls and pages down and up", async () => {
  const app = mount(basic);
  await press(app, "vertical");
  await ready(app);
  viewport(app).focus();
  await app.user.keyboard("{ArrowRight}{ArrowDown}");
  await shows(app, "b");
  expect(log(app)).toBe("2");
});

test("in right-to-left text, the next slide is to the left", async () => {
  const app = mount(basic);
  await press(app, "toggle");
  await press(app, "rtl");
  await press(app, "toggle");
  await ready(app);
  // It starts on its default page.
  await shows(app, "b");
  viewport(app).focus();
  await app.user.keyboard("{ArrowLeft}");
  await shows(app, "c");
  expect(viewport(app).scrollLeft).toBeLessThan(-500);
  expect(log(app)).toBe("3");
});

test("with more slides in view, pages that can't be scrolled to are one", async () => {
  const app = mount(basic);
  await press(app, "three in view");
  await expect.poll(() => status(app)).toBe("1 / 3");
  // An indicator for a page there isn't is hidden.
  expect(app.queryByRole("button", { name: "Page 4" })).toBe(null);
  await press(app, "auto");
  await expect.poll(() => status(app)).toBe("1 / 2");
  await press(app, "Next slide");
  await shows(app, "c");
  expect(["c", "d", "e"].map((id) => app.getByTestId(id).dataset.current)).toEqual([undefined, "", ""]);
});

test("when slides go, so do their pages", async () => {
  const app = mount(basic);
  await ready(app);
  await press(app, "Page 5");
  await shows(app, "e");
  await press(app, "two slides");
  await shows(app, "b");
  await expect.poll(() => status(app)).toBe("2 / 2");
});

test("looping, Next on the last page goes to the first", async () => {
  const app = mount(basic);
  await press(app, "loop");
  await ready(app);
  await press(app, "Previous slide");
  await shows(app, "e");
  await press(app, "Next slide");
  await shows(app, "a");
  expect(log(app)).toBe("5 1");
});

test("controlled, it shows its owner's page, and scrolls back from one the owner refuses", async () => {
  const app = mount(basic);
  await press(app, "control");
  await ready(app);
  swipe(app, 290);
  await shows(app, "b");
  await press(app, "to four");
  await shows(app, "d");
  await press(app, "refuse");
  swipe(app, -290);
  await expect.poll(() => log(app)).toBe("2 3");
  await shows(app, "d");
  await press(app, "Previous slide");
  await expect.poll(() => log(app)).toBe("2 3 3");
  await shows(app, "d");
  expect(status(app)).toBe("4 / 5");
});

test("it goes on by itself, pauses under the pointer and stops for the keyboard", async () => {
  const app = mount(basic);
  await press(app, "toggle");
  await press(app, "rotate");
  await press(app, "toggle");
  await ready(app);
  const root = app.getByTestId("root");
  await app.user.hover(app.getByRole("button", { name: "to four" }));
  await expect.poll(() => log(app)).toContain("2 3");
  expect(root.dataset.playing).toBe("");
  expect(app.getByTestId("status").getAttribute("aria-live")).toBe("off");
  await app.user.hover(viewport(app));
  await expect.poll(() => root.dataset.paused).toBe("");
  const seen = log(app);
  await new Promise((resolve) => setTimeout(resolve, 250));
  expect(log(app)).toBe(seen);
  await app.user.unhover(viewport(app));
  await expect.poll(() => log(app)).not.toBe(seen);
  // After a Tab, focus moved by script counts as the keyboard's in every engine.
  app.getByRole("button", { name: "toggle" }).focus();
  await app.user.keyboard("{Tab}");
  viewport(app).focus();
  await expect.poll(() => root.dataset.playing).toBe(undefined);
  expect(log(app)).toMatch(/ stop$/);
  await press(app, "Play");
  expect(log(app)).toMatch(/ stop play$/);
});

/** Where the viewport is scrolled to once it rests. */
const rested = async (app: App) => {
  let last = -1;
  await expect
    .poll(
      () => {
        const at = viewport(app).scrollLeft;
        const isStill = at === last;
        last = at;
        return isStill;
      },
      { interval: 100, timeout: 3000 },
    )
    .toBe(true);
  return last;
};

test("with scroll padding, a person can scroll on after a button", async () => {
  const app = mount(basic);
  // As much as 10px: 50% of 300, less 140.
  await press(app, "padded");
  await press(app, "toggle");
  await press(app, "toggle");
  await ready(app);
  await press(app, "Next slide");
  await expect.poll(() => viewport(app).scrollLeft).toBeGreaterThan(280);
  expect(await rested(app)).toBe(290);
  app.getByRole("link", { name: "link d" }).focus();
  await expect.poll(() => status(app)).toBe("4 / 5");
  expect(await rested(app)).toBe(890);
  expect(status(app)).toBe("4 / 5");
});

test("a centered page of more slides rests in the middle", async () => {
  const app = mount(basic);
  await press(app, "centered");
  await ready(app);
  await press(app, "Next slide");
  await expect.poll(() => viewport(app).scrollLeft).toBeGreaterThan(100);
  // Slides c and d, from 200 to 400, in 300.
  expect(await rested(app)).toBe(150);
  expect(status(app)).toBe("2 / 3");
});

test("it waits for slides that come late, and leaves the browser its keys", async () => {
  const app = mount(basic);
  await press(app, "no slides");
  await press(app, "rotate");
  await press(app, "toggle");
  await press(app, "toggle");
  // Longer than its interval.
  await new Promise((resolve) => setTimeout(resolve, 200));
  await press(app, "five slides");
  await expect.poll(() => log(app), { timeout: 3000 }).toContain("2");
  viewport(app).focus();
  const back = new KeyboardEvent("keydown", {
    key: "ArrowLeft",
    altKey: true,
    bubbles: true,
    cancelable: true,
  });
  viewport(app).dispatchEvent(back);
  expect(back.defaultPrevented).toBe(false);
});
