import { describe, expect, test } from "vitest";
import {
  activeItem,
  createLabelSearch,
  enabledKeys,
  endRow,
  firstRow,
  keptRows,
  movedIndex,
  rangeBetween,
  renderedRows,
  withKeys,
  withoutKeys,
  type ListItem,
  type Move,
} from "./impl/list-data.ts";

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const below = (limit: number) => Math.floor(random() * limit);

/** A list of up to `most` items, each disabled with a chance that itself varies (so some lists are all disabled). */
function randomList(most: number): ListItem[] {
  const chance = random() < 0.1 ? 1 : random() * 0.8;
  return Array.from({ length: below(most + 1) }, (_, index) => ({
    key: `k${index}`,
    disabled: random() < chance,
  }));
}

function shuffled<T>(list: T[]): T[] {
  return list
    .map((value) => [random(), value] as const)
    .toSorted(([a], [b]) => a - b)
    .map(([, value]) => value);
}

/** Runs `law` on many random cases. It names what a case breaks through `check`; the first such case is returned. */
function firstBroken(law: (check: (ok: boolean, what: string) => void) => unknown): object | undefined {
  let broken: { what: string; input: unknown } | undefined;
  for (let run = 0; run < 20000 && !broken; run += 1) {
    const failed: string[] = [];
    const input = law((ok, what) => {
      if (!ok) failed.push(what);
    });
    if (failed.length > 0) broken = { what: failed.join("; "), input };
  }
  return broken;
}

const same = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((value, at) => value === b[at]);

describe("virtual rows", () => {
  test("every row in view is rendered, none out of range, and no more than the viewport needs", () => {
    const broken = firstBroken((check) => {
      const count = random() < 0.1 ? below(3) : below(random() < 0.5 ? 20 : 20000);
      const rowHeight = random() < 0.5 ? 1 + below(80) : 1 + random() * 80;
      const height = random() * 900;
      const overscan = below(6);
      // Also past the end, as after the list shrank, and before the start, as Safari reports while it bounces.
      const top = (random() * 1.6 - 0.3) * count * rowHeight;
      const start = firstRow(top, height, rowHeight, count, overscan);
      const end = endRow(top, height, rowHeight, count, overscan);
      const keep = random() < 0.2 ? undefined : below(count + 4) - 2;
      const rows = renderedRows(start, end, keep, count);

      check(rows.length <= Math.ceil(height / rowHeight) + 2 + overscan * 2, "too many rows");
      check(
        rows.every((row, at) => row >= 0 && row < count && (at === 0 || row > rows[at - 1])),
        "out of range or order",
      );
      check(keep === undefined || keep < 0 || keep >= count || rows.includes(keep), "kept row missing");
      // Where the browser settles once the list has its size, and the rows it shows there.
      const settled = Math.min(Math.max(top, 0), Math.max(0, count * rowHeight - height));
      const inView = (row: number) =>
        row * rowHeight < settled + height - 1e-6 && (row + 1) * rowHeight > settled + 1e-6;
      check(start === 0 || !inView(start - 1), "row above missing");
      check(end === count || !inView(end), "row below missing");
      check(count === 0 || height === 0 || rows.some(inView), "blank");
      return { count, rowHeight, height, overscan, top, keep };
    });
    expect(broken).toBeUndefined();
  });
});

describe("focus", () => {
  const moves: Move[] = ["next", "previous", "first", "last", "page-next", "page-previous"];

  test("a move lands on an enabled item, in its direction, and next misses none", () => {
    const broken = firstBroken((check) => {
      const items = randomList(12);
      const enabled = items.flatMap((item, index) => (item.disabled ? [] : [index]));
      const move = moves[below(moves.length)];
      const loop = random() < 0.5;
      const page = 1 + below(5);
      const at = below(enabled.length);
      const from = enabled[at] ?? -1;
      const to = movedIndex(items, from, move, loop, page);
      const last = enabled.length - 1;

      if (enabled.length === 0) {
        check(to === -1, "moved in a list with nothing enabled");
      } else {
        check(enabled.includes(to), "not an enabled item");
        const expected = {
          first: enabled[0],
          last: enabled[last],
          next: enabled[at < last ? at + 1 : loop ? 0 : last],
          previous: enabled[at > 0 ? at - 1 : loop ? last : 0],
        };
        if (move === "page-next") check(to > from || at === last, "page went nowhere");
        else if (move === "page-previous") check(to < from || at === 0, "page went nowhere");
        else check(to === expected[move], "wrong item");
        // A page passes the row a page away only when there is no enabled one before it.
        const passed = enabled.filter((index) =>
          to > from ? index > from && index < to : index < from && index > to,
        );
        check(
          !move.startsWith("page") || Math.abs(to - from) <= page || passed.length === 0,
          "page overshot",
        );
      }
      return { items, move, loop, page, from, to };
    });
    expect(broken).toBeUndefined();
  });

  test("the active item stays the same one wherever it moves; gone or disabled, the nearest takes over", () => {
    const broken = firstBroken((check) => {
      const items = randomList(12);
      const active = activeItem(items, random() < 0.3 ? undefined : { key: undefined, index: below(12) });
      const changed = shuffled(items)
        .filter(() => random() < 0.7)
        .map(({ key, disabled }) => ({ key, disabled: random() < 0.2 ? !disabled : disabled }));
      const after = activeItem(changed, active);

      const enabled = changed.flatMap((item, index) => (item.disabled ? [] : [index]));
      if (enabled.length === 0) {
        check(after.key === undefined && after.index === -1, "active in a list with nothing enabled");
      } else {
        check(enabled.includes(after.index) && changed[after.index].key === after.key, "not an enabled item");
        const place = Math.min(Math.max(active.index, 0), changed.length - 1);
        const nearest = Math.min(...enabled.map((index) => Math.abs(index - place)));
        const isThere = enabled.some((index) => changed[index].key === active.key);
        check(isThere ? after.key === active.key : Math.abs(after.index - place) === nearest, "wrong item");
      }
      return { items, active, changed, after };
    });
    expect(broken).toBeUndefined();
  });
});

describe("selection", () => {
  test("a range adds exactly the enabled items between its ends, either way round, and loses and repeats none", () => {
    const broken = firstBroken((check) => {
      const items = randomList(12);
      const enabled = enabledKeys(items);
      if (enabled.length === 0) return undefined;
      const from = below(items.length);
      const reached = enabled[below(enabled.length)];
      const to = items.findIndex((item) => item.key === reached);
      // Keys that a filter has taken out of the list stay selected.
      const selected = shuffled([...enabled, "elsewhere"]).filter(() => random() < 0.4);
      const range = rangeBetween(enabled, `k${from}`, reached);
      const next = withKeys(selected, range);

      // From an item that was disabled since, there is no range to speak of: only the item reached.
      const [low, high] = items[from].disabled ? [to, to] : [Math.min(from, to), Math.max(from, to)];
      const expected = items.flatMap((item, index) =>
        !item.disabled && index >= low && index <= high ? [item.key] : [],
      );
      check(same(range, expected), "wrong range");
      check(
        items[from].disabled === true || same(rangeBetween(enabled, reached, `k${from}`), range),
        "one way only",
      );
      check(same(next.slice(0, selected.length), selected), "lost or moved a key");
      check(new Set(next).size === next.length, "repeated a key");
      check(
        next.slice(selected.length).every((key) => range.includes(key)) &&
          range.every((key) => next.includes(key)),
        "added other than the range",
      );
      check(
        same(
          withoutKeys(next, range),
          selected.filter((key) => !range.includes(key)),
        ),
        "removed other than the range",
      );
      return { items, from, to, selected, next };
    });
    expect(broken).toBeUndefined();
  });
});

test("a row that didn't change stays the same object, and any other is the new one", () => {
  const before = [
    { key: "a", index: 0 },
    { key: "b", index: 1 },
  ];
  const next = [
    { key: "b", index: 1 },
    { key: "a", index: 5 },
    { key: "c", index: 6 },
  ];
  const rows = keptRows(next, before);
  expect(rows).toEqual(next);
  expect(rows.map((row) => before.includes(row))).toEqual([true, false, false]);
  expect(
    keptRows(
      before.map(({ key, index }) => ({ key, index })),
      before,
    ),
  ).toBe(before);
});

describe("label search", () => {
  const labels = ["Apple", "Apricot", "Banana", "Blackberry", undefined, "Cherry"];
  const at = (index: number) => labels[index];

  test("extends while typing, cycles on a repeated letter, and gives -1 for no match", () => {
    const [find, reset] = createLabelSearch();
    expect(find("a", labels.length, -1, at)).toBe(0);
    expect(find("p", labels.length, 0, at)).toBe(0);
    expect(find("r", labels.length, 0, at)).toBe(1);
    reset();
    expect(find("b", labels.length, 1, at)).toBe(2);
    expect(find("b", labels.length, 2, at)).toBe(3);
    expect(find("b", labels.length, 3, at)).toBe(2);
    reset();
    expect(find("z", labels.length, 0, at)).toBe(-1);
    expect(find("a", 0, -1, at)).toBe(-1);
  });
});
