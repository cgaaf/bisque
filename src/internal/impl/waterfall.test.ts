import { describe, expect, test } from "vitest";
import { barOf, formatTime, fullRange, positionOf, stepOf, ticksOf } from "./waterfall.ts";

const read = (time: number, step: number) => formatTime(time, step, "en");
let seed = 11;
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};
const moment = (start: number, range: [number, number]) =>
  barOf({ key: "a", start, duration: 0 } as never, range);

describe("a waterfall's axis", () => {
  test("runs from the earliest start to the latest end, of nested spans too", () => {
    const inner = { key: "b", start: 5, duration: 100 };
    expect(fullRange([{ key: "a", start: 10, duration: 20, children: [inner] }])).toEqual([5, 105]);
    expect(fullRange([])).toEqual([0, 0]);
  });

  test("a bar is the part of its span that the axis shows", () => {
    for (let i = 0; i < 3000; i++) {
      const range: [number, number] = [random() * 100, 100 + random() * 100];
      const span = { key: "a", start: random() * 300 - 50, duration: random() * 200 };
      const { start, size, isOutside } = barOf(span, range);
      expect({ range, span, inside: start >= 0 && size >= 0 && start + size <= 100 + 1e-9 }).toMatchObject({
        inside: true,
      });
      const shown = Math.min(span.start + span.duration, range[1]) - Math.max(span.start, range[0]);
      expect(size).toBeCloseTo((Math.max(0, shown) / (range[1] - range[0])) * 100, 6);
      expect(isOutside).toBe(shown <= 0);
      const at = positionOf(Math.max(span.start, range[0]), range);
      expect(start).toBeCloseTo(Math.min(100, at), 6);
    }
    // A moment has no size, inside the range or not.
    expect(moment(0, [0, 0])).toEqual({ start: 0, size: 0, isOutside: false });
    expect([5, 10, 20, 21].map((start) => moment(start, [10, 20]).isOutside)).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });

  test("ticks are round times inside it, evenly apart, no more than asked for and at least a few", () => {
    for (let i = 0; i < 5000; i++) {
      const origin = random() < 0.5 ? 0 : Math.floor(random() * 1e12);
      const length = 10 ** (random() * 10 - 1);
      const start = origin + (random() < 0.3 ? 0 : random() * length);
      const most = 2 + Math.floor(random() * 9);
      const ticks = ticksOf([start, start + length], origin, most);
      const step = ticks.length > 1 ? ticks[1] - ticks[0] : 0;
      const slack = length * 1e-6 + 1e-3;
      expect({
        input: { start, length, origin, most, ticks },
        count: ticks.length <= most && ticks.length >= Math.floor((most - 1) / 3),
        inside: ticks.every((tick) => tick >= start - slack && tick <= start + length + slack),
        even: ticks.every((tick, at) => Math.abs(tick - ticks[0] - at * step) < slack),
        complete:
          ticks.length < 2 ||
          (ticks[0] - step < start + slack && ticks.at(-1)! + step > start + length - slack),
      }).toMatchObject({ count: true, inside: true, even: true, complete: true });
    }
    expect(ticksOf([0, 1000], 0, 6)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(ticksOf([0, 170_000], 0, 6)).toEqual([0, 60_000, 120_000]);
    expect(ticksOf([1130, 1700], 1100, 4)).toEqual(
      [1200, 1300, 1400, 1500, 1600, 1700].filter((t) => t % 200 === 100),
    );
    expect(ticksOf([5, 5], 0, 6)).toEqual([]);
  });

  test("a time reads in the largest unit it has one of", () => {
    expect([
      read(340, 200),
      read(1200, 200),
      read(90_000, 30_000),
      read(5_400_000, 1_800_000),
      read(0, 1),
    ]).toEqual(["340 ms", "1.2 sec", "1.5 min", "1.5 hr", "0 ms"]);
    expect(formatTime(3_600_000, undefined, "en")).toBe("1 hr");
    // Zoomed in on a late time.
    expect([read(60_020, 20), read(12_005, 5), read(3_610_000, 10_000)]).toEqual([
      "60.02 sec",
      "12,005 ms",
      "3,610 sec",
    ]);
  });

  test("no two ticks read the same", () => {
    for (let i = 0; i < 3000; i++) {
      const start = random() * 10 ** Math.floor(random() * 8);
      const length = 10 ** (random() * 9 - 2);
      const most = 2 + Math.floor(random() * 10);
      const range: [number, number] = [start, start + length];
      const labels = ticksOf(range, 0, most).map((time) => formatTime(time, stepOf(range, most), "en"));
      expect({ start, length, most, labels, distinct: new Set(labels).size }).toMatchObject({
        distinct: labels.length,
      });
    }
  });
});
