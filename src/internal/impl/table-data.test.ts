// The table's arithmetic against its laws, on generated data, and beside the slow, obvious way to work out each.
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  aggregates,
  arrange,
  compareValues,
  countValues,
  defaultTest,
  groupRows,
  isEmpty,
  isFiltering,
  keepParents,
  numberRows,
  passAll,
  rangeOf,
  rankValues,
  rowsIn,
  sortByRank,
  type Group,
} from "./table-data.ts";

const every = (length: number) => Uint32Array.from({ length }, (_, row) => row);
const empty = fc.constantFrom(null, undefined, "", Number.NaN);
const number = fc.oneof(fc.integer({ min: -20, max: 20 }), fc.double({ noNaN: true }));
const text = fc.oneof(fc.string({ maxLength: 4 }), fc.constantFrom("a", "A", "á", "item 2", "item 10"));
const column = fc.oneof(
  fc.array(fc.oneof({ weight: 5, arbitrary: number }, empty), { maxLength: 40 }),
  fc.array(fc.oneof({ weight: 5, arbitrary: text }, empty), { maxLength: 40 }),
  fc.array(fc.oneof({ weight: 5, arbitrary: fc.date({ noInvalidDate: true }) }, empty), { maxLength: 40 }),
  fc.array(fc.oneof(number, text, fc.boolean(), empty), { maxLength: 40 }),
);

describe("sorting", () => {
  test("is what comparing the values does: every row once, ties in order, empty values last", async () => {
    await fc.assert(
      fc.property(column, fc.boolean(), (values, desc) => {
        // Mixed types have no order that holds for every three values; ranks are for columns that have one.
        fc.pre(new Set(values.filter((value) => !isEmpty(value)).map((value) => typeof value)).size < 2);
        const sorted = [...sortByRank(every(values.length), rankValues(values), desc)];
        const slow = [...every(values.length)].toSorted((a, b) => {
          if (isEmpty(values[a]) || isEmpty(values[b]))
            return Number(isEmpty(values[a])) - Number(isEmpty(values[b]));
          return compareValues(values[a], values[b]) * (desc ? -1 : 1);
        });
        expect(sorted).toEqual(slow);
      }),
    );
  });

  test("never loses or repeats a row, whatever the values", async () => {
    await fc.assert(
      fc.property(column, fc.boolean(), (values, desc) => {
        const sorted = sortByRank(every(values.length), rankValues(values), desc);
        expect([...sorted].toSorted((a, b) => a - b)).toEqual([...every(values.length)]);
      }),
    );
  });

  test("by several columns is by the first, and where that ties by the next", async () => {
    const cell = fc.integer({ min: 0, max: 3 });
    await fc.assert(
      fc.property(
        fc.array(fc.tuple(cell, cell, cell)),
        fc.tuple(fc.boolean(), fc.boolean(), fc.boolean()),
        (table, desc) => {
          let rows = every(table.length);
          for (const at of [2, 1, 0])
            rows = sortByRank(rows, rankValues(table.map((row) => row[at])), desc[at]) as never;
          const slow = [...every(table.length)].toSorted((a, b) => {
            const at = [0, 1, 2].find((each) => table[a][each] !== table[b][each]);
            return at === undefined ? 0 : (table[a][at] - table[b][at]) * (desc[at] ? -1 : 1);
          });
          expect([...rows]).toEqual(slow);
        },
      ),
    );
  });

  test("puts text in the order people do", () => {
    const values = ["item 10", "Item 2", "Émile", "zoe", "eva"];
    expect([...sortByRank(every(5), rankValues(values), false)].map((row) => values[row])).toEqual([
      "Émile",
      "eva",
      "Item 2",
      "item 10",
      "zoe",
    ]);
  });

  test("orders Temporal values", () => {
    const values = ["2026-03-01", "2025-01-01", "2026-01-01"].map((day) => Temporal.PlainDate.from(day));
    expect([...sortByRank(every(3), rankValues(values), false)]).toEqual([1, 2, 0]);
  });
});

describe("filtering", () => {
  const mask = fc.array(fc.array(fc.constantFrom(0, 1), { minLength: 12, maxLength: 12 }), { maxLength: 4 });
  test("lets through the rows that every filter does, in whatever order the filters are", async () => {
    await fc.assert(
      fc.property(mask, (masks) => {
        const typed = masks.map((bits) => Uint8Array.from(bits));
        const rows = [...rowsIn(passAll(12, typed))];
        expect(rows).toEqual([...every(12)].filter((row) => masks.every((bits) => bits[row] === 1)));
        expect([...rowsIn(passAll(12, typed.toReversed()))]).toEqual(rows);
      }),
    );
  });

  test.each([
    ["José", "jose", true],
    ["north", "NOR", true],
    [1250, "25", true],
    [null, "", false],
    [undefined, "undefined", false],
    ["paid", ["paid", "due"], true],
    ["late", ["paid", "due"], false],
    [["red", "blue"], ["blue"], true],
    [["red", "blue"], ["green"], false],
    [5, { min: 5 }, true],
    [4, { min: 5 }, false],
    [5, { max: 5 }, true],
    [6, { min: 1, max: 5 }, false],
    [null, { max: 5 }, false],
    [0, 0, true],
    [false, false, true],
    [true, false, false],
    [new Date(5), new Date(5), true],
    [new Date(5), { min: new Date(6) }, false],
  ])("%o with the filter %o: %s", (value, query, passes) => {
    expect(defaultTest(query)(value, undefined)).toBe(passes);
  });

  test("an empty filter value isn't a filter", () => {
    expect([undefined, null, "", [], {}, { min: undefined, max: "" }].filter(isFiltering)).toEqual([]);
    expect([0, false, "a", ["a"], { min: 0 }, new Date(0)].every(isFiltering)).toBe(true);
  });
});

type Node = { id: number; children: Node[] };
// Each row under an earlier one or at the top: deep and wide trees come out equally often.
const tree = fc.array(fc.record({ id: fc.nat(9), above: fc.nat() }), { maxLength: 24 }).map((rows) => {
  const roots: Node[] = [];
  const made: Node[] = [];
  for (const { id, above } of rows) {
    const node = { id, children: [] };
    (made[(above % (made.length + 1)) - 1]?.children ?? roots).push(node);
    made.push(node);
  }
  return roots;
});
const childrenOf = (row: Node) => row.children;

describe("trees", () => {
  test("are numbered depth first, each row's descendants right after it", async () => {
    const count = (rows: Node[]): number => rows.reduce((sum, row) => sum + 1 + count(row.children), 0);
    await fc.assert(
      fc.property(tree, (roots) => {
        const nodes = numberRows(roots, childrenOf);
        expect(nodes.data).toHaveLength(count(roots));
        nodes.data.forEach((row: Node, at) => {
          const { parent, place, end, depth } = nodes.tree!;
          expect(end[at] - at - 1).toBe(count(row.children));
          const siblings = parent[at] < 0 ? roots : (nodes.data[parent[at]] as Node).children;
          expect(siblings[place[at]]).toBe(row);
          expect(depth[at]).toBe(parent[at] < 0 ? 0 : depth[parent[at]] + 1);
        });
      }),
    );
  });

  test("a filtered tree has its matches and what is above them, and nothing else", async () => {
    await fc.assert(
      fc.property(tree, fc.nat(9), (roots, wanted) => {
        const nodes = numberRows(roots, childrenOf);
        const match = Uint8Array.from(nodes.data, (row: Node) => Number(row.id === wanted));
        const { parent, end } = nodes.tree!;
        const kept = keepParents(match, parent);
        const slow = nodes.data.map((_, at) => Number(match.subarray(at, end[at]).includes(1)));
        expect([...kept]).toEqual(slow);
      }),
    );
  });

  test("shown open, every row that was kept is there once, below its parent; closed, only the top level", async () => {
    await fc.assert(
      fc.property(tree, fc.boolean(), (roots, desc) => {
        const nodes = numberRows(roots, childrenOf);
        const { parent } = nodes.tree!;
        const sorted = sortByRank(
          every(nodes.data.length),
          rankValues(nodes.data.map((row: Node) => row.id)),
          desc,
        );
        const top = [...sorted].filter((row) => parent[row] < 0);
        const shown = [
          ...arrange(
            sorted,
            nodes,
            top,
            () => 0,
            () => true,
          ),
        ];
        expect(shown.toSorted((a, b) => a - b)).toEqual([...every(nodes.data.length)]);
        expect(shown.filter((row, at) => shown.indexOf(parent[row]) >= at)).toEqual([]);
        expect([
          ...arrange(
            sorted,
            nodes,
            top,
            () => 0,
            () => false,
          ),
        ]).toEqual(top);
      }),
    );
  });
});

describe("groups", () => {
  const row = fc.record({
    team: fc.constantFrom("north", "south", "", null, undefined),
    role: fc.constantFrom("nurse", "doctor"),
    pay: fc.oneof(fc.integer({ min: 0, max: 100 }), fc.constant(null)),
  });
  type Row = { team?: string | null; role: string; pay: number | null };
  const leaves = (groups: Group[]): Group[] =>
    groups.flatMap((group) => (group.groups.length > 0 ? leaves(group.groups) : [group]));

  test("hold every row once, and their sums add up to the whole", async () => {
    await fc.assert(
      fc.property(fc.array(row), (rows: Row[]) => {
        const values = (id: string) => rows.map((each) => each[id as keyof Row]);
        const groups = groupRows(every(rows.length), ["team", "role"], values);
        const flat = leaves(groups).flatMap((group) => Array.from(group.rows));
        expect(flat.toSorted((a, b) => a - b)).toEqual([...every(rows.length)]);
        const pay = (numbers: Iterable<number>) =>
          aggregates.sum(Array.from(numbers, (at) => rows[at].pay)) as number;
        const whole = pay(every(rows.length));
        expect(groups.reduce((sum, group) => sum + pay(group.rows), 0)).toBe(whole);
        expect(leaves(groups).reduce((sum, group) => sum + pay(group.rows), 0)).toBe(whole);
        const ids = groups.flatMap((group) => [group.id].concat(group.groups.map((under) => under.id)));
        expect(new Set(ids).size).toBe(ids.length);
      }),
    );
  });

  test("two dates of one day are one group", () => {
    const days = [new Date(0), new Date(0), new Date(1)];
    expect(groupRows(every(3), ["day"], () => days).map((group) => group.rows.length)).toEqual([2, 1]);
  });
});

test("counts and ranges", () => {
  expect([...countValues(every(5), ["a", "b", null, "b", ["a", "b"]])]).toEqual([
    ["b", 3],
    ["a", 2],
  ]);
  expect(rangeOf([3, null, 1, 2])).toEqual({ min: 1, max: 3 });
  expect(rangeOf([null, ""])).toBeUndefined();
});

test("sums leave out empty values", () => {
  const values = [4, null, 1, 3, undefined];
  const results = Object.fromEntries(
    Object.entries(aggregates).map(([name, sumUp]) => [name, sumUp(values)]),
  );
  expect(results).toEqual({
    count: 5,
    sum: 8,
    mean: 8 / 3,
    median: 3,
    min: 1,
    max: 4,
    range: { min: 1, max: 4 },
    unique: [4, 1, 3],
  });
  expect(aggregates.mean([])).toBeUndefined();
  expect(aggregates.median([null])).toBeUndefined();
});

test("a filter's list matches dates that are equal", () => {
  const matches = defaultTest([new Date(5), Temporal.PlainDate.from("2026-01-02")]);
  expect(
    [new Date(5), new Date(6), Temporal.PlainDate.from("2026-01-02"), "x"].map((value) => matches(value, {})),
  ).toEqual([true, false, true, false]);
});

test("a date that isn't one is an empty value", () => {
  const dates = [new Date(""), new Date(5)];
  expect(countValues(Uint32Array.of(0, 1), dates).size).toBe(1);
  expect(groupRows(Uint32Array.of(0, 1), ["due"], () => dates).map(({ value }) => value)).toEqual([
    undefined,
    dates[1],
  ]);
  expect([...sortByRank(Uint32Array.of(0, 1), rankValues(dates), true)]).toEqual([1, 0]);
});

test("values that read the same are one group, so that every group's id is its own", async () => {
  const values = fc.array(fc.constantFrom(1, "1", 1n, 2, true, "true", null, "", undefined), {
    minLength: 1,
  });
  await fc.assert(
    fc.property(values, (list) => {
      const groups = groupRows(Uint32Array.from(list.keys()), ["v"], () => list);
      expect(new Set(groups.map(({ id }) => id)).size).toBe(groups.length);
      expect(groups.flatMap(({ rows }) => Array.from(rows)).toSorted((a, b) => a - b)).toEqual([
        ...list.keys(),
      ]);
    }),
  );
});

test("the mean and median of bigints", () => {
  expect([aggregates.mean([1n, 4n]), aggregates.median([1n, 4n]), aggregates.sum([1n, 4n])]).toEqual([
    2.5,
    2.5,
    5n,
  ]);
});
