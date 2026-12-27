// The arithmetic of a schedule, against a page made of numbers: `Page` renders what `window` asks for, measures it and
// scrolls as ./schedule.ts does. The same on a real page is in ../../schedule/schedule.browser.test.ts.
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { Layout, Sizes, type Extra, type Grid, type Window } from "./schedule-layout.ts";

type Item = { key: string; height: number };
type Shape = { days: Item[][][]; head: number; foot: number; gap: number; rowGap: number };

const OVERSCAN = 100;

class Page {
  readonly shape: Shape;
  readonly layout: Layout;
  readonly height: number;
  scroll = 0;
  /** Whether the view reached an end of the rows while it settled, as a browser doesn't scroll past one. */
  stopped = false;
  window: Window;
  extra: Extra = {};
  constructor(shape: Shape, height: number, estimate: number) {
    this.shape = shape;
    this.height = height;
    const grid: Grid = {
      rows: shape.days.map((_, row) => `${row}`),
      cells: (row) => shape.days[row].map((_, column) => `${row}-${column}`),
      items: (cell) => this.items(cell).map(({ key }) => key),
    };
    this.layout = new Layout(grid, new Sizes(estimate));
    this.window = this.layout.window({ top: 0, height }, OVERSCAN);
    this.settle();
  }
  items(cell: string): Item[] {
    const [row, column] = cell.split("-").map(Number);
    return this.shape.days[row][column];
  }
  /** Where a browser puts what is rendered: rows and items one after the other, inside the room kept for the rest. */
  drawn(): Map<string, { top: number; bottom: number }> {
    const { head, foot, gap, rowGap } = this.shape;
    const places = new Map<string, { top: number; bottom: number }>();
    let y = this.window.before - this.scroll;
    for (const { row, cells } of this.window.rows) {
      let most = 0;
      cells.forEach((cell, column) => {
        const items = this.items(`${row}-${column}`);
        const shown = [...items.keys()].filter(
          (at) => at === cell.kept || (at >= cell.start && at < cell.end),
        );
        let at = y + head + cell.before;
        shown.forEach((index, place) => {
          if (place > 0) at += gap;
          places.set(items[index].key, { top: at, bottom: at + items[index].height });
          at += items[index].height;
        });
        most = Math.max(most, at + cell.after - y);
      });
      places.set(`row ${row}`, { top: y, bottom: y + most + foot });
      y += most + foot + rowGap;
    }
    return places;
  }
  measure(): boolean {
    const { sizes } = this.layout;
    const places = this.drawn();
    let changed = false;
    const set = (map: Map<string, number>, key: string, value: number) => {
      if (Math.abs((map.get(key) ?? -1) - value) < 1e-6) return;
      map.set(key, value);
      changed = true;
    };
    sizes.gap = this.shape.gap;
    sizes.rowGap = this.shape.rowGap;
    sizes.head = this.shape.head;
    for (const { row, cells } of this.window.rows)
      cells.forEach((_, column) => {
        const cell = `${row}-${column}`;
        for (const { key } of this.items(cell)) {
          const place = places.get(key);
          if (place) set(sizes.heights, Sizes.key(cell, key), place.bottom - place.top);
        }
      });
    this.layout.forget();
    for (const { row } of this.window.rows) {
      set(sizes.feet, `${row}`, this.shape.foot);
      sizes.foot = this.shape.foot;
    }
    this.layout.forget();
    return changed;
  }
  /** Items whole or partly in view, as drawn, but not one that is only kept and stands anywhere. */
  seen() {
    const { kept } = this.extra;
    const cells = this.window.rows.find(({ row }) => row === kept?.row)?.cells ?? [];
    const astray = cells.findIndex((cell) => cell.kept >= 0);
    const not = astray < 0 ? undefined : this.items(`${kept!.row}-${astray}`)[kept!.index].key;
    return new Map(
      [...this.drawn()].filter(
        ([key, { top, bottom }]) => !key.startsWith("row") && key !== not && bottom > 0 && top < this.height,
      ),
    );
  }
  placeOf(key: string): number {
    const [row, column, index] = key.split("/").map(Number);
    return this.layout.place({ row, cell: `${row}-${column}`, index }).top - this.scroll;
  }
  settle(): void {
    this.stopped = false;
    const [anchor] = this.seen();
    for (let round = 0; ; round++) {
      if (round > 30) throw new Error("never settles");
      this.window = this.layout.window({ top: this.scroll, height: this.height }, OVERSCAN, this.extra);
      const changed = this.measure();
      // What is rendered next is where the new sizes put it.
      this.window = this.layout.window({ top: this.scroll, height: this.height }, OVERSCAN, this.extra);
      // By the arithmetic: smaller heights than reckoned with can leave it out of what is rendered for a round.
      const moved = anchor ? this.placeOf(anchor[0]) - anchor[1].top : 0;
      const to = Math.min(Math.max(0, this.scroll + moved), scrollable(this));
      this.stopped ||= to !== this.scroll + moved;
      const same = Math.abs(to - this.scroll) < 1e-6;
      this.scroll = to;
      if (!changed && same) break;
    }
  }
}

const height = fc.integer({ min: 20, max: 90 });
const shapes: fc.Arbitrary<Shape> = fc
  .record({
    days: fc.array(fc.array(fc.array(height, { maxLength: 40 }), { minLength: 3, maxLength: 3 }), {
      minLength: 1,
      maxLength: 8,
    }),
    head: fc.integer({ min: 0, max: 40 }),
    foot: fc.integer({ min: 0, max: 30 }),
    gap: fc.integer({ min: 0, max: 8 }),
    rowGap: fc.integer({ min: 0, max: 8 }),
  })
  .map(({ head, foot, gap, rowGap, days }) => ({
    head,
    foot,
    gap,
    rowGap,
    days: days.map((row, r) =>
      row.map((cell, c) => cell.map((tall, i): Item => ({ key: `${r}/${c}/${i}`, height: tall }))),
    ),
  }));
/** Scrolls as people do: a little, or with the scrollbar to anywhere. */
const scrolls = fc.array(
  fc.oneof(
    fc.record({ by: fc.integer({ min: -400, max: 400 }) }),
    fc.record({ to: fc.double({ min: 0, max: 1, noNaN: true }) }),
  ),
  { maxLength: 25 },
);
const scrollable = (page: Page) => {
  const { tops } = page.layout;
  return Math.max(0, tops[tops.length - 1] - page.shape.rowGap - page.height);
};
const next = (page: Page, step: { by: number } | { to: number }) => {
  const most = scrollable(page);
  return "by" in step ? Math.min(Math.max(0, page.scroll + step.by), most) : step.to * most;
};
const runs = { numRuns: 300 };
const estimates = fc.integer({ min: 10, max: 150 });

test("everything in view is rendered, where it would be if nothing were left out", async () => {
  await fc.assert(
    fc.property(shapes, estimates, scrolls, (shape, estimate, steps) => {
      const page = new Page(shape, 600, estimate);
      for (const step of steps) {
        page.scroll = next(page, step);
        page.settle();
        const drawn = page.drawn();
        const places: [number | undefined, number][] = [];
        for (const { row, cells } of page.window.rows)
          cells.forEach((_, column) => {
            const { top: at, bottom } = drawn.get(`row ${row}`)!;
            // Above the view a row's heights are still reckoned: what it holds isn't there yet, nor seen.
            if (bottom <= 0) return;
            let top = at + shape.head;
            for (const item of page.items(`${row}-${column}`)) {
              if (top + item.height > 0 && top < page.height) places.push([drawn.get(item.key)?.top, top]);
              top += item.height + shape.gap;
            }
          });
        for (const [is, should] of places) expect(is).toBeCloseTo(should, 4);
        // And there is no room in view that a row left out should fill: only the gap beside one that ends at the edge.
        const rows = page.window.rows.map(({ row }) => drawn.get(`row ${row}`)!);
        const inView = rows.filter(({ top, bottom }) => bottom > 0 && top < page.height);
        const all = shape.days.length;
        expect(inView[0].top - shape.rowGap <= 0 || page.window.rows[0].row === 0).toBe(true);
        expect(
          inView.at(-1)!.bottom + shape.rowGap >= page.height || page.window.rows.at(-1)!.row === all - 1,
        ).toBe(true);
      }
    }),
    runs,
  );
});

test("nothing in view moves when a height turns out different, only with the scroll", async () => {
  await fc.assert(
    fc.property(shapes, estimates, scrolls, (shape, estimate, steps) => {
      const page = new Page(shape, 600, estimate);
      for (const step of steps) {
        page.scroll = next(page, step);
        // Seen before the new sizes are known, and still in view: painted, or about to be.
        const before = page.seen();
        page.settle();
        if (page.stopped) continue;
        const after = page.drawn();
        for (const [key, { top }] of before) expect(after.get(key)?.top).toBeCloseTo(top, 4);
      }
    }),
    runs,
  );
});

test("the item that has to stay is rendered wherever the view is, and takes no room", async () => {
  await fc.assert(
    fc.property(shapes, estimates, scrolls, fc.nat(), (shape, estimate, steps, pick) => {
      const all = shape.days.flatMap((row, r) =>
        row.flatMap((cell, c) => cell.map((item, index) => ({ item, row: r, cell: `${r}-${c}`, index }))),
      );
      fc.pre(all.length > 0);
      const { item, ...kept } = all[pick % all.length];
      const page = new Page(shape, 600, estimate);
      page.extra = { kept };
      page.settle();
      const { tops } = page.layout;
      for (const step of steps) {
        page.scroll = next(page, step);
        page.settle();
        expect(page.drawn().has(item.key)).toBe(true);
        const bottoms = [...page.drawn()].filter(([key]) => key.startsWith("row")).map(([, at]) => at.bottom);
        const end = Math.max(...bottoms) + page.window.after + page.scroll;
        expect(end).toBeCloseTo(page.layout.tops[tops.length - 1] - shape.rowGap, 4);
      }
    }),
    runs,
  );
});
