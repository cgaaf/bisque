import * as fc from "fast-check";
import { expect, test } from "vitest";
import { areaPath, chartBars, chartPosition, chartScale, linePath, type ChartSeries } from "./chart.ts";

const value = fc.oneof(
  fc.constant(null),
  fc.integer({ min: -1000, max: 1000 }),
  fc.double({ min: -1e9, max: 1e9, noNaN: true }),
  fc.double({ min: -1e-3, max: 1e-3, noNaN: true }),
);
const someSeries = fc
  .array(fc.array(value, { minLength: 1, maxLength: 12 }), { minLength: 1, maxLength: 5 })
  .map((all): ChartSeries[] => all.map((values, at) => ({ key: `${at}`, label: `${at}`, values })));
const end = fc.option(fc.integer({ min: -2000, max: 2000 }), { nil: undefined });
const numbers = (series: ChartSeries[]) =>
  series.flatMap(({ values }) => values.filter((each) => each !== null));

test("the axis holds every value and every stack, in even round steps", async () => {
  await fc.assert(
    fc.property(
      someSeries,
      fc.boolean(),
      end,
      end,
      fc.integer({ min: 1, max: 10 }),
      (series, stacked, min, max, count) => {
        const scale = chartScale(series, stacked, min, max, count);
        const { low, high, ticks } = scale;
        const slack = (high - low) * 1e-9;
        expect(high).toBeGreaterThan(low);
        const all = numbers(series);
        expect(all.every((each) => each >= low - slack && each <= high + slack)).toBe(true);
        const length = Math.max(...series.map(({ values }) => values.length));
        for (let at = 0; at < length; at += 1)
          for (const bar of chartBars(series, at, stacked, scale)) {
            expect(bar.bottom).toBeGreaterThanOrEqual(-1e-6);
            expect(bar.bottom + bar.height).toBeLessThanOrEqual(100 + 1e-6);
          }
        // An end that was asked for is kept when the values allow it, and 0 is there when none was.
        const kept = stacked || min === undefined || all.some((each) => each < min);
        expect(kept || low === min).toBe(true);
        expect(low).toBeLessThanOrEqual(min ?? 0);
        expect(high).toBeGreaterThanOrEqual(min === undefined && max === undefined ? 0 : low);
        // Steps are even, and 1, 2 or 5 times a power of ten.
        const steps = ticks.slice(1).map((tick, at) => tick - ticks[at]);
        for (const step of steps) {
          expect(Math.abs(step - steps[0])).toBeLessThanOrEqual(slack * 10);
          const lead = step / 10 ** Math.floor(Math.log10(step * (1 + 1e-9)));
          expect([1, 2, 5].some((round) => Math.abs(lead - round) < 1e-3)).toBe(true);
        }
        expect(ticks.length).toBeLessThanOrEqual(count + 3);
      },
    ),
    { numRuns: 3000 },
  );
});

test("the smallest number there is has an axis", () => {
  const { low, high } = chartScale(
    [{ key: "a", label: "A", values: [5e-324] }],
    false,
    undefined,
    undefined,
    1,
  );
  expect([low, high]).toEqual([0, 1e-300]);
});

test("the steps of large numbers that lie close together are apart", () => {
  const values = [1_700_000_000_001, 1_700_000_000_009];
  const { ticks } = chartScale([{ key: "a", label: "A", values }], false, 1_700_000_000_000, undefined, 4);
  expect(ticks.map((tick) => tick - 1_700_000_000_000)).toEqual([0, 5, 10]);
});

test("a stack is as tall as the sum of its values, without gaps, on each side of 0", async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer({ min: -100, max: 100 }), { minLength: 1, maxLength: 6 }), (values) => {
      const series = values.map((each, at) => ({ key: `${at}`, label: "", values: [each] }));
      const scale = chartScale(series, true, undefined, undefined, 4);
      const bars = chartBars(series, 0, true, scale);
      const zero = chartPosition(scale, 0);
      for (const negative of [false, true]) {
        const side = bars.filter((bar) => bar.negative === negative && bar.height > 0);
        const sum = values.filter((each) => each < 0 === negative).reduce((a, b) => a + Math.abs(b), 0);
        const tall = side.reduce((total, bar) => total + bar.height, 0);
        expect(tall).toBeCloseTo(Math.abs(chartPosition(scale, negative ? -sum : sum) - zero), 6);
        let at = zero;
        for (const bar of side) {
          expect(negative ? bar.bottom + bar.height : bar.bottom).toBeCloseTo(at, 6);
          at = negative ? bar.bottom : bar.bottom + bar.height;
        }
        expect(side.filter((bar) => bar.outer)).toHaveLength(side.length > 0 ? 1 : 0);
      }
    }),
    { numRuns: 1000 },
  );
});

const scaleOf = (values: (number | null)[], min?: number, max?: number) =>
  chartScale([{ key: "a", label: "A", values }], false, min, max, 4);

test("round steps, as a person would choose them", () => {
  expect(scaleOf([3, 41, 78])).toEqual({ low: 0, high: 80, ticks: [0, 20, 40, 60, 80] });
  expect(scaleOf([1.5, 4.2], 1, 5)).toEqual({ low: 1, high: 5, ticks: [1, 2, 3, 4, 5] });
  expect(scaleOf([0.1, 0.3])).toEqual({ low: 0, high: 0.3, ticks: [0, 0.1, 0.2, 0.3] });
  expect(scaleOf([-20, 30])).toEqual({ low: -20, high: 40, ticks: [-20, 0, 20, 40] });
  // Nothing to show is still an axis.
  expect(scaleOf([null])).toEqual({ low: 0, high: 1, ticks: [0, 0.5, 1] });
  expect(scaleOf([], 1, 5)).toEqual({ low: 1, high: 5, ticks: [1, 2, 3, 4, 5] });
});

test("a line breaks where a value is missing, and its area comes back to 0", () => {
  const scale = { low: 0, high: 10, ticks: [] };
  expect(linePath([0, 10, null, 5], 4, scale)).toBe("M12.5 100L37.5 0M87.5 50L87.5 50");
  expect(areaPath([0, 10], 2, scale)).toBe("M25 100L75 0L75 100L25 100Z");
  expect(areaPath([-5, 5], 2, { low: -10, high: 10, ticks: [] })).toBe("M25 75L75 25L75 50L25 50Z");
  expect(linePath([null, null], 2, scale)).toBe("");
});
