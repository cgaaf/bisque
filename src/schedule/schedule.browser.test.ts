// Schedule in Chromium, Firefox and WebKit: what it renders, that nothing jumps, how it moves, and the keyboard. The
// arithmetic is tested on numbers alone, in ../internal/impl/schedule-layout.test.ts.
/* oxlint-disable no-await-in-loop -- steps, one after another */
import { within } from "@testing-library/dom";
import * as fc from "fast-check";
import { expect, onTestFinished, test } from "vitest";
import { flush, frame, mount } from "../test/browser.ts";
import going from "./fixtures/going.rx";
import month from "./fixtures/month.rx";
import opening from "./fixtures/opening.rx";

const CSS = `
  .scroller { height: 600px; width: 770px; overflow: auto; font: 14px/18px sans-serif }
  .row { display: grid; grid-template-columns: repeat(7, 1fr); min-height: 90px }
  .cell { position: relative; min-width: 0; padding: 4px }
  .cell::before, .item::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #eee }
  .cell { isolation: isolate }
  h3 { margin: 0; font: inherit }
  .items { display: grid; gap: 3px }
  .item { position: relative; isolation: isolate; display: grid; padding: 4px; border: 0; margin: 0; font: inherit; text-align: start }
  .compact .item { padding: 1px 4px }
  .compact span { display: none }
  .moving { transition: 150ms linear }
`;

function setup(fixture = month) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  onTestFinished(() => style.remove());
  const view = mount(fixture);
  const scroller = view.container.querySelector<HTMLElement>("[data-testid=scroller]")!;
  const body = view.container.querySelector<HTMLElement>("[data-testid=body]")!;
  let added = 0;
  const press = (name: string) => {
    if (name === "Add") added++;
    within(view.container).getByRole("button", { name }).click();
    flush();
  };
  const items = () => [...body.querySelectorAll<HTMLElement>("[data-item]")];
  const item = (id: string) => body.querySelector<HTMLElement>(`[data-item="${id}"]`);
  /** The items in view, each with where its top is. */
  const seen = () => {
    const { top, bottom } = scroller.getBoundingClientRect();
    const boxes = items().map((each) => [each.dataset.item!, each.getBoundingClientRect()] as const);
    return new Map(
      boxes.filter(([, box]) => box.bottom > top && box.top < bottom).map(([id, box]) => [id, box.top]),
    );
  };
  /** What of the view is empty that shouldn't be: before, between or after the items of a cell, or the rows. */
  const gaps = () => {
    const { top: edge, bottom } = scroller.getBoundingClientRect();
    const rows = [...body.querySelectorAll<HTMLElement>("[data-row]")];
    const found = [...body.querySelectorAll<HTMLElement>("[data-items]")].flatMap((stack) => {
      const day = stack.dataset.items!;
      const boxes = [...stack.children].map((each) => {
        const { top } = each.getBoundingClientRect();
        return { top, end: top + looks(each as HTMLElement), id: (each as HTMLElement).dataset.item! };
      });
      // The events that were added come before the others.
      const extra = day === "2026-12-01" ? added : 0;
      const count = Number(stack.parentElement!.querySelector("small")!.textContent);
      const [first, last] = [boxes[0], boxes.at(-1)];
      if (!first || !last) {
        const box = stack.getBoundingClientRect();
        return box.top < bottom && box.bottom > edge ? [`nothing in ${day}`] : [];
      }
      const empty = boxes.slice(1).flatMap(({ top, id }, before) => {
        const { end } = boxes[before];
        return end > edge && top < bottom && Math.abs(top - end - 3) > 1 ? [`before ${id}`] : [];
      });
      if (first.id !== (extra ? "added0" : `${day}#0`) && first.top - 3 > edge)
        empty.push(`above ${first.id}`);
      if (last.id !== `${day}#${count - extra - 1}` && last.end + 3 < bottom) empty.push(`below ${last.id}`);
      return empty;
    });
    for (const [at, row] of rows.slice(1).entries()) {
      const [end, { top }] = [
        rows[at].getBoundingClientRect().top + looks(rows[at].querySelector("[data-cell]")!),
        row.getBoundingClientRect(),
      ];
      if (end > edge && top < bottom && Math.abs(top - end) > 1) found.push(`before ${row.dataset.row}`);
    }
    const [first, last] = [rows[0], rows.at(-1)!];
    if (!first.dataset.row!.endsWith("w0") && first.getBoundingClientRect().top > edge + 1)
      found.push("above rows");
    if (
      !last.dataset.row!.endsWith("w4") &&
      last.getBoundingClientRect().top + looks(last.querySelector("[data-cell]")!) < bottom - 1
    )
      found.push("below rows");
    return found;
  };
  /** Scrolls, and waits until the browser has told of it. */
  const scroll = async (top: number) => {
    scroller.scrollTop = top;
    await frame();
    await frame();
  };
  return { ...view, scroller, body, press, items, item, seen, gaps, scroll };
}

/** From the top of its row: rows that were never seen are reckoned, so how far down that is may differ. */
const place = (of: Element) =>
  of.getBoundingClientRect().top - of.closest("[data-row]")!.getBoundingClientRect().top;
/** The item with focus. */
const at = () => (document.activeElement as HTMLElement).dataset.item;

test("renders what is in view, with the room of the rest", async () => {
  const { items, body, scroller, getByRole } = setup();
  await frame();
  expect(items().length).toBeGreaterThan(60);
  expect(items().length).toBeLessThan(200);
  expect(getByRole("grid").getAttribute("aria-rowcount")).toBe("6");
  expect(body.offsetHeight).toBeGreaterThan(4000);
  expect(scroller.scrollHeight).toBeGreaterThanOrEqual(body.offsetHeight);
});

test("nothing jumps while scrolling", async () => {
  const { scroll, scroller, seen } = setup();
  await frame();
  for (const by of [200, 350, 90, 400, 400, 400, -300, 500, -900, 2500, -350, -350, -350, -350]) {
    const [before, from] = [seen(), scroller.scrollTop];
    await scroll(from + by);
    const after = seen();
    expect(after.size).toBeGreaterThan(30);
    const moves = [...before].flatMap(([id, top]) => (after.has(id) ? [after.get(id)! - top] : []));
    // All by the same.
    expect(Math.max(...moves) - Math.min(...moves)).toBeLessThan(1);
  }
});

test("nothing jumps when what comes into view is far smaller than reckoned", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.integer({ min: 20, max: 90 }), { minLength: 5, maxLength: 5 }),
      fc.double({ min: 0.2, max: 1, noNaN: true }),
      fc.array(fc.integer({ min: -400, max: 200 }), { minLength: 1, maxLength: 8 }),
      async (heights, to, steps) => {
        // The first week is high, so all that hasn't been measured is reckoned to be.
        const style = document.createElement("style");
        style.textContent = [200, ...heights]
          .map((height, week) => `.row[data-row$="w${week}"] .item { height: ${height}px }`)
          .join("\n");
        document.head.append(style);
        const { scroller, seen, scroll, unmount } = setup();
        await frame();
        await scroll(to * (scroller.scrollHeight - scroller.clientHeight));
        for (const by of steps) {
          scroller.scrollTop += by;
          const before = seen();
          await frame();
          await frame();
          const after = seen();
          const { scrollTop, scrollHeight, clientHeight } = scroller;
          if (scrollTop <= 0 || scrollTop >= scrollHeight - clientHeight - 1) continue;
          expect(before.size).toBeGreaterThan(0);
          for (const [id, top] of before) expect(Math.abs((after.get(id) ?? Infinity) - top)).toBeLessThan(1);
        }
        unmount();
        style.remove();
      },
    ),
    { numRuns: 25, plugins: [fc.interruptAfterTimeLimit(20_000)] },
  );
}, 30_000);

test("what is in view is where it would be with everything rendered", async () => {
  const { scroll, seen, item } = setup();
  await frame();
  // Another one, high enough to render it all.
  const all = mount(month);
  const view = all.getAllByTestId("scroller").at(-1)!;
  view.style.height = "60000px";
  const filler = document.createElement("div");
  filler.style.height = "61000px";
  view.append(filler);
  await frame();
  await frame();
  expect(view.querySelectorAll("[data-item]").length).toBeGreaterThan(700);
  for (const top of [0, 700, 1500, 9000, 2600, 2300, 1900, 400]) {
    await scroll(top);
    expect(seen().size).toBeGreaterThan(30);
    for (const id of seen().keys())
      expect(place(item(id)!)).toBeCloseTo(place(view.querySelector(`[data-item="${id}"]`)!), 0);
  }
});

test("heights of labels are taken again when the width changes", async () => {
  const { scroll, seen, scroller } = setup();
  await frame();
  await scroll(1300);
  const [first, top] = [...seen()][0];
  const from = scroller.scrollTop;
  scroller.style.width = "520px";
  await frame();
  await frame();
  // More labels take two lines, so there is more above; what was at the top still is.
  expect(scroller.scrollTop).toBeGreaterThan(from + 50);
  expect(seen().get(first)).toBeCloseTo(top, 0);
});

test("a day that turns out higher than reckoned is seen beside one that is higher still", async () => {
  const { scroller, press, item, scroll } = setup();
  await frame();
  for (let n = 0; n < 60; n++) press("Add");
  await scroll(1800);
  // With another width no height is known, and by the usual one the second day ends far above the view.
  const style = document.createElement("style");
  style.textContent = ".row .item { height: 90px } .row .cell:first-child .item { height: 30px }";
  document.head.append(style);
  onTestFinished(() => style.remove());
  scroller.style.width = "760px";
  await frame();
  await frame();
  const { top, bottom } = scroller.getBoundingClientRect();
  const day = document.querySelector('[data-items="2026-12-02"]')!.closest("[data-cell]")!;
  const start = day.getBoundingClientRect().top + 4 + day.querySelector("h3")!.offsetHeight;
  const inView = Array.from({ length: 21 }, (_, n) => ({ n, y: start + n * 93 })).filter(
    ({ y }) => y + 90 > top && y < bottom,
  );
  expect(inView.length).toBeGreaterThan(0);
  for (const { n, y } of inView)
    expect(item(`2026-12-02#${n}`)?.getBoundingClientRect().top).toBeCloseTo(y, 0);
});

test("what is added above the view doesn't move it, and at the top it shows", async () => {
  const { scroll, seen, press, item } = setup();
  await frame();
  await scroll(500);
  const before = seen();
  press("Add");
  await frame();
  const [first, top] = [...before][0];
  expect(seen().get(first)).toBeCloseTo(top, 0);
  await scroll(0);
  press("Add");
  await frame();
  expect(item("added1")).not.toBeNull();
  expect(seen().has("added0")).toBe(true);
});

test("another month, and one with little in it", async () => {
  const { items, press, scroll, seen, body } = setup();
  await frame();
  press("Other month");
  await frame();
  expect(items()[0].dataset.item).toBe("2027-02-01#0");
  await scroll(3000);
  press("Few");
  await frame();
  await frame();
  expect(seen().size).toBeGreaterThan(10);
  expect(body.offsetHeight).toBeLessThan(2500);
});

/** The height an item is drawn with: its surface, less what is cut off. */
const looks = (item: HTMLElement) => {
  const cut = /inset\(\S+ \S+ ([\d.]+)px/.exec(getComputedStyle(item).clipPath);
  return Number.parseFloat(getComputedStyle(item, "::before").height) - Number(cut?.[1] ?? 0);
};
/** After a press: what is rendered, measured and set off in the same task, before the browser paints. */
const settled = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
/** Holds everything that moves at one time of it, as a frame would show it. */
const hold = (time: number) => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = time;
  }
};

test("compact and expanded: everything moves from where it was to where it is, with no gap on the way", async () => {
  const { body, press, scroll, seen, gaps, item, items } = setup();
  body.classList.add("moving");
  await frame();
  for (const start of [1200, 2000, 0]) {
    await scroll(start);
    for (let turn = 0; turn < 2; turn++) {
      const before = seen();
      const heights = [...before.keys()].map((id) => [id, looks(item(id)!)] as const);
      press("Compact");
      await settled();
      expect(document.getAnimations().length).toBeGreaterThan(20);
      hold(0);
      for (const [id, top] of before) expect(item(id)?.getBoundingClientRect().top).toBeCloseTo(top, 0);
      for (const [id, height] of heights) expect(looks(item(id)!)).toBeCloseTo(height, 0);
      for (const time of [0, 40, 75, 120, 149.99]) {
        hold(time);
        expect(gaps()).toEqual([]);
      }
      const last = new Map(items().map((each) => [each.dataset.item, each.getBoundingClientRect().top]));
      for (const animation of document.getAnimations()) animation.finish();
      await frame();
      await frame();
      for (const [id, top] of seen()) expect(last.get(id)).toBeCloseTo(top, 0);
    }
  }
});

test("a change on the way goes on from where everything is drawn", async () => {
  const { body, press, scroll, seen, item } = setup();
  body.classList.add("moving");
  await frame();
  await scroll(1200);
  press("Compact");
  await settled();
  hold(60);
  const before = new Map(
    [...seen().keys()].map((id) => [id, [item(id)!.getBoundingClientRect().top, looks(item(id)!)]]),
  );
  press("Compact");
  await settled();
  hold(0);
  for (const [id, [top, height]] of before) {
    expect(item(id)!.getBoundingClientRect().top).toBeCloseTo(top, 0);
    expect(looks(item(id)!)).toBeCloseTo(height, 0);
  }
});

test("a day that opens pushes the others away: they are seen until they are gone, and come back from where they are", async () => {
  const { body, press, scroll, seen, item } = setup(opening);
  body.classList.add("moving");
  await frame();
  await scroll(20);
  const before = seen();
  press("Open");
  await settled();
  hold(0);
  for (const [id, top] of before) expect(item(id)?.getBoundingClientRect().top).toBeCloseTo(top, 0);
  hold(30);
  const now = seen();
  const still = [...now].filter(([id]) => before.has(id));
  expect(still.length).toBeGreaterThan(20);
  press("Open");
  await settled();
  hold(0);
  for (const [id, top] of still) expect(item(id)?.getBoundingClientRect().top).toBeCloseTo(top, 0);
  // Opened again while it closes, each still has the height it is drawn with.
  hold(30);
  const heights = [...seen().keys()].map((id) => [id, looks(item(id)!)] as const);
  press("Open");
  await settled();
  hold(0);
  for (const [id, height] of heights) expect(looks(item(id)!)).toBeCloseTo(height, 0);
});

test("scrolling on the way brings in what moves with the rest", async () => {
  const { body, press, scroll, items, gaps, scroller } = setup();
  body.classList.add("moving");
  await frame();
  await scroll(1200);
  press("Compact");
  await settled();
  hold(75);
  const moving = () => items().filter((each) => each.getAnimations().length > 0);
  const known = new Set(moving());
  // Told of at once, before what sets off has run its time.
  scroller.scrollTop += 290;
  scroller.dispatchEvent(new Event("scroll"));
  hold(75);
  const added = moving().filter((each) => !known.has(each));
  expect(added.length).toBeGreaterThan(5);
  expect(gaps()).toEqual([]);
});

test("scrolling on the way brings in a row that moves with the one before", async () => {
  const { body, press, scroller } = setup();
  scroller.style.height = "760px";
  body.classList.add("moving");
  await frame();
  press("Compact");
  await settled();
  const [first, next] = body.querySelectorAll<HTMLElement>("[data-row]");
  hold(0);
  scroller.scrollTop = first.offsetHeight - 760 + 40;
  scroller.dispatchEvent(new Event("scroll"));
  expect(next.getAnimations().length).toBeGreaterThan(0);
  const end = first.getBoundingClientRect().top + looks(first.querySelector("[data-cell]")!);
  expect(next.getBoundingClientRect().top).toBeCloseTo(end, 0);
});

test("without a duration the change is there at once", async () => {
  const { press, scroll, seen } = setup();
  await frame();
  await scroll(1200);
  press("Compact");
  await settled();
  expect(document.getAnimations()).toEqual([]);
  expect(seen().size).toBeGreaterThan(60);
});

test("the keyboard: one stop, and every item can be reached", async () => {
  const { user, items, item, seen, body, scroller } = setup();
  await frame();
  const stops = () => items().filter((each) => each.tabIndex === 0);
  expect(stops().map((each) => each.dataset.item)).toEqual(["2026-12-01#0"]);
  item("2026-12-01#0")!.focus();
  for (const [key, to] of [
    ["{ArrowDown}", "2026-12-01#1"],
    ["{ArrowUp}", "2026-12-01#0"],
    ["{ArrowRight}", "2026-12-02#0"],
    ["{End}", "2026-12-07#0"],
    ["{ArrowRight}", "2026-12-07#0"],
    ["{Home}", "2026-12-01#0"],
    ["{Control>}{End}{/Control}", "2026-12-35#21"],
    ["{Control>}{Home}{/Control}", "2026-12-01#0"],
  ]) {
    await user.keyboard(key);
    expect(at()).toBe(to);
    expect(seen().has(to)).toBe(true);
    expect(stops()).toEqual([document.activeElement]);
  }
  // Out of one row and into the next, all the way in view.
  const count = Number(body.querySelector("small")!.textContent);
  for (let press = 0; press < count; press++) {
    await user.keyboard("{ArrowDown}");
    const box = document.activeElement!.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(view.top - 1);
    expect(box.bottom).toBeLessThanOrEqual(view.bottom + 1);
  }
  expect(at()).toBe("2026-12-08#0");
  await user.keyboard("{ArrowUp}");
  expect(at()).toBe(`2026-12-01#${count - 1}`);
  await user.keyboard("{PageUp}");
  expect(Number(at()!.split("#")[1])).toBeLessThan(count - 5);
});

test("the item with focus stays in the document wherever the view is", async () => {
  const { user, item, scroll, items, seen } = setup();
  await frame();
  item("2026-12-02#3")!.focus();
  const element = document.activeElement;
  await scroll(5000);
  expect(document.activeElement).toBe(element);
  expect(element!.isConnected).toBe(true);
  expect(seen().has("2026-12-02#3")).toBe(false);
  expect(items().length).toBeLessThan(250);
  await user.keyboard("{ArrowDown}");
  expect(at()).toBe("2026-12-02#4");
  expect(seen().has("2026-12-02#4")).toBe(true);
});

test("a scroll by the app counts, also when it changes the items at once", async () => {
  const { press, scroll, scroller } = setup();
  await scroll(3000);
  scroller.scrollTop = 0;
  press("Add");
  await frame();
  await frame();
  expect(scroller.scrollTop).toBe(0);
});

/** Where a row starts in what scrolls. */
const topOf = (row: string, { body, scroller }: { body: HTMLElement; scroller: HTMLElement }) =>
  body.querySelector(`[data-row="${row}"]`)!.getBoundingClientRect().top -
  scroller.getBoundingClientRect().top;

test("goes to a row or an item: as it opens, with what was just added, and from an action", async () => {
  const view = setup(going);
  await frame();
  expect(Math.abs(topOf("2026-12-w3", view))).toBeLessThan(1);
  view.press("In an action");
  await expect.poll(() => view.body.querySelector('[data-row="2026-12-w4"]')).not.toBeNull();
  await frame();
  expect(Math.abs(topOf("2026-12-w4", view))).toBeLessThan(1);
  view.press("Add");
  await frame();
  expect(view.seen().has("new")).toBe(true);
  view.press("Other month");
  await frame();
  expect(Math.abs(topOf("2027-02-w3", view))).toBeLessThan(1);
});

test("hidden, it renders no more than before, and shown again it is where it was", async () => {
  const { press, items, seen } = setup(going);
  await frame();
  const [count, before] = [items().length, [...seen().keys()]];
  press("Hide");
  await frame();
  await frame();
  expect(items().length).toBeLessThanOrEqual(count + 50);
  press("Hide");
  await frame();
  await frame();
  expect([...seen().keys()]).toEqual(before);
});

test("another function with the same text is another function", async () => {
  const { press, body } = setup(going);
  await frame();
  const first = () =>
    body.querySelector<HTMLElement>('[data-items="2026-12-22"] > *')!.dataset.item!.split("#")[0];
  expect(first()).toBe("2026-12-22");
  press("By the other day");
  await frame();
  expect(first()).toBe("2026-12-15");
});

test("moves with the first of several transitions", async () => {
  const { body, press } = setup();
  body.style.transition = "color 150ms cubic-bezier(0, 0, 1, 1), opacity 150ms ease";
  await frame();
  press("Compact");
  await settled();
  expect(document.getAnimations().length).toBeGreaterThan(20);
});

test("measured while it is drawn smaller, nothing jumps later", async () => {
  const { body, scroller, seen, scroll } = setup();
  scroller.style.transform = "scale(0.9)";
  await frame();
  await scroll(1);
  scroller.style.transform = "";
  await frame();
  const before = seen();
  await scroll(201);
  const moves = [...before].flatMap(([id, top]) => (seen().has(id) ? [seen().get(id)! - top] : []));
  expect(moves.length).toBeGreaterThan(20);
  for (const move of moves) expect(move).toBeCloseTo(-200, 0);
  expect(body.isConnected).toBe(true);
});

test("opened far down while it is drawn smaller, or not at all, nothing is missing once it has grown", async () => {
  for (const size of ["0.8", "0"]) {
    const view = setup();
    const { scroller, scroll, gaps, seen, unmount } = view;
    scroller.style.transform = `scale(${size})`;
    await frame();
    await scroll(6000);
    scroller.style.transform = "";
    await frame();
    expect(seen().size).toBeGreaterThan(20);
    expect(gaps()).toEqual([]);
    unmount();
  }
});

test("gone elsewhere as the layout changes, it is there at once", async () => {
  const { press, body, gaps } = setup(going);
  body.classList.add("moving");
  await frame();
  await frame();
  press("Compact and up");
  await frame();
  expect(document.getAnimations()).toEqual([]);
  expect(gaps()).toEqual([]);
});

test("scrolled far just before the layout changes, it is there at once", async () => {
  const { body, scroller, press, gaps } = setup();
  body.classList.add("moving");
  scroller.style.height = "200px";
  await frame();
  scroller.scrollTop = 1858;
  press("Compact");
  await settled();
  expect(document.getAnimations()).toEqual([]);
  expect(scroller.scrollTop).toBe(1858);
  expect(gaps()).toEqual([]);
});

test("the browser's own shortcuts are left to it", async () => {
  const { item } = setup();
  await frame();
  item("2026-12-02#0")!.focus();
  for (const keys of [
    { key: "ArrowLeft", altKey: true },
    { key: "ArrowLeft", metaKey: true },
  ]) {
    const event = new KeyboardEvent("keydown", { ...keys, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(at()).toBe("2026-12-02#0");
  }
});

test("whatever is done in whatever order, no item is missing from the view", async () => {
  const step = fc.oneof(
    { weight: 4, arbitrary: fc.record({ scroll: fc.integer({ min: 0, max: 6000 }) }) },
    { weight: 4, arbitrary: fc.record({ by: fc.integer({ min: -500, max: 500 }) }) },
    { weight: 3, arbitrary: fc.record({ press: fc.constantFrom("Compact", "Other month", "Add") }) },
    { weight: 1, arbitrary: fc.record({ width: fc.integer({ min: 450, max: 900 }) }) },
    { weight: 1, arbitrary: fc.record({ height: fc.integer({ min: 200, max: 700 }) }) },
  );
  await fc.assert(
    fc.asyncProperty(
      fc.boolean(),
      fc.array(fc.tuple(step, fc.nat({ max: 3 })), { minLength: 5, maxLength: 12 }),
      async (opens, steps) => {
        const { body, scroller, press, gaps, seen, unmount } = setup(opens ? opening : month);
        body.classList.add("moving");
        await frame();
        for (const [does, frames] of steps) {
          if ("scroll" in does) scroller.scrollTop = does.scroll;
          else if ("by" in does) scroller.scrollTop += does.by;
          else if ("press" in does) press(opens ? "Open" : does.press);
          else if ("width" in does) scroller.style.width = `${does.width}px`;
          else scroller.style.height = `${does.height}px`;
          // Sometimes at once, sometimes in the middle of a movement.
          for (let wait = frames; wait > 0; wait--) await frame();
        }
        await frame();
        await frame();
        // What is added on the way is at its place at once, and the others only when they get there.
        if (steps.some(([does]) => "press" in does && (opens || does.press === "Add"))) {
          for (const animation of document.getAnimations()) animation.finish();
          await frame();
        }
        expect(seen().size).toBeGreaterThan(0);
        expect(gaps()).toEqual([]);
        unmount();
      },
    ),
    { numRuns: 25, plugins: [fc.interruptAfterTimeLimit(20_000)] },
  );
}, 30_000);
