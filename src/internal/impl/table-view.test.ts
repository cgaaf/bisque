// The arithmetic of a table's window. What it does on a page is in ../../table/table.browser.test.ts.
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { Heights, rangeIn } from "./table-view.ts";

const lists = fc
  .record({ rowHeight: fc.integer({ min: 1, max: 60 }), count: fc.integer({ min: 0, max: 80 }) })
  .chain(({ rowHeight, count }) =>
    fc.record({
      rowHeight: fc.constant(rowHeight),
      count: fc.constant(count),
      others: fc.uniqueArray(
        fc.record({ at: fc.nat({ max: Math.max(0, count - 1) }), height: fc.integer({ min: 1, max: 200 }) }),
        { selector: ({ at }) => at, maxLength: count },
      ),
    }),
  );
/** The same, the slow way. */
const add = (rowHeight: number, others: { at: number; height: number }[], to: number) =>
  Array.from({ length: to }, (_, at) => others.find((other) => other.at === at)?.height ?? rowHeight).reduce(
    (sum, height) => sum + height,
    0,
  );

test("a row starts where the heights before it add up to", async () => {
  await fc.assert(
    fc.property(lists, ({ rowHeight, count, others }) => {
      const heights = new Heights(rowHeight, others);
      for (let at = 0; at <= count; at++) expect(heights.startOf(at)).toBe(add(rowHeight, others, at));
    }),
  );
});

test("every row that is in view is rendered, wherever the table is scrolled to", async () => {
  await fc.assert(
    fc.property(
      lists,
      fc.integer({ min: -400, max: 9000 }),
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 5 }),
      ({ rowHeight, count, others }, top, height, overscan) => {
        const heights = new Heights(rowHeight, others);
        const { start, end } = rangeIn(heights, count, { top, height }, overscan);
        expect(start).toBeGreaterThanOrEqual(0);
        expect(end).toBeLessThanOrEqual(count);
        const bottom = heights.startOf(count) - height;
        const rows = Array.from({ length: count }, (_, at) => at);
        const seen = rows.filter((at) => heights.startOf(at + 1) > top && heights.startOf(at) < top + height);
        expect(seen.filter((at) => at < start || at >= end)).toEqual([]);
        // Scrolled past the end, as a table that has just got shorter is: a view full of the last rows.
        const past = rangeIn(heights, count, { top: Math.max(top, bottom), height }, overscan);
        expect(past).toEqual(rangeIn(heights, count, { top: bottom, height }, overscan));
        // No more than those, the rows beyond each edge, and the ones that only touch it.
        const most = top <= bottom && seen.length > 0 ? seen.length + 2 * overscan + 2 : count;
        expect(end - start).toBeLessThanOrEqual(most);
      },
    ),
  );
});
