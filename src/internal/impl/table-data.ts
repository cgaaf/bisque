// The table's arithmetic, on plain arrays: ranking a column's values, sorting, filtering, trees and groups.
// Pure, with no signals; ./table.ts decides when each step runs again.
//
// A row is its number in the data, and every step takes and gives an array of those numbers, so a hundred
// thousand rows cost a few typed arrays and no objects. Sorting is where the time would go. Each column's
// distinct values are compared once and numbered in order (their ranks); after that a sort by any columns, in
// any direction, is one counting pass per column, with no comparisons at all.

// oxlint-disable-next-line typescript/no-explicit-any
type Any = any;

/** Nothing to sort, search or count: these go last, whichever way a column is sorted. */
export function isEmpty(value: unknown): boolean {
  if (typeof value === "object")
    return value === null || (value instanceof Date && Number.isNaN(value.getTime()));
  return value === undefined || value === "" || Number.isNaN(value);
}

const collator = /* @__PURE__ */ new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** The order two values have by default: numbers and dates by size, text as a person would sort it. */
export function compareValues(a: Any, b: Any): number {
  if (typeof a === "string" && typeof b === "string") return collator.compare(a, b);
  if (typeof a === typeof b && typeof a !== "object") return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "object" && typeof b === "object") {
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    // Temporal's values refuse `<`, and each type has a `compare` instead.
    if (a.constructor === b.constructor && typeof a.constructor?.compare === "function")
      return a.constructor.compare(a, b);
  }
  return collator.compare(String(a), String(b));
}

export type Ranks = {
  /** Each row's place among the column's distinct values; `count` for an empty value. */
  of: Uint32Array;
  count: number;
};

/** Numbers a column's values in order. Values that compare as equal get the same number. */
export function rankValues(values: readonly unknown[], compare = compareValues): Ranks {
  const numbers = new Map<unknown, number>();
  const distinct: unknown[] = [];
  const of = new Uint32Array(values.length);
  for (let row = 0; row < values.length; row++) {
    const value = values[row];
    const empty = isEmpty(value);
    let number = empty ? 0 : numbers.get(value);
    if (number === undefined) {
      number = distinct.push(value);
      numbers.set(value, number);
    }
    of[row] = number;
  }
  const order = distinct.map((_, at) => at).toSorted((a, b) => compare(distinct[a], distinct[b]));
  const rankOf = new Uint32Array(distinct.length + 1);
  let count = 0;
  for (let at = 0; at < order.length; at++) {
    if (at > 0 && compare(distinct[order[at - 1]], distinct[order[at]]) !== 0) count++;
    rankOf[order[at] + 1] = count;
  }
  if (order.length > 0) count++;
  rankOf[0] = count;
  for (let row = 0; row < of.length; row++) of[row] = rankOf[of[row]];
  return { of, count };
}

/** `rows` ordered by a column. Rows that tie keep the order they came in, so sorting by several columns is this
 * once for each, the least important first. */
export function sortByRank(rows: Uint32Array, { of, count }: Ranks, descending: boolean): Uint32Array {
  const place = (row: number) => (descending && of[row] < count ? count - 1 - of[row] : of[row]);
  const starts = new Uint32Array(count + 2);
  for (const row of rows) starts[place(row) + 1]++;
  for (let at = 1; at < starts.length; at++) starts[at] += starts[at - 1];
  const sorted = new Uint32Array(rows.length);
  for (const row of rows) sorted[starts[place(row)]++] = row;
  return sorted;
}

/** Text as it is searched: without case or accents. */
export function fold(text: string): string {
  const lower = text.toLowerCase();
  // oxlint-disable-next-line no-control-regex
  return /^[\0-\x7f]*$/.test(lower) ? lower : lower.normalize("NFD").replace(/\p{M}/gu, "");
}

export type Test = (value: Any, row: Any) => boolean;

/** Whether a filter's value filters anything: `undefined`, `""`, `[]` and `{}` don't. */
export function isFiltering(query: unknown): boolean {
  if (isEmpty(query)) return false;
  if (Array.isArray(query)) return query.length > 0;
  if (Object.getPrototypeOf(query) !== Object.prototype) return true;
  return Object.values(query as object).some((bound) => !isEmpty(bound));
}

/**
 * What a filter value means when its column has no `filter` of its own, by its type: text is looked for in the
 * value, `{ min, max }` is a range (either end may be left out), a list matches any of its values, and anything
 * else matches what equals it. A cell that holds a list matches when any of its values does.
 */
export function defaultTest(query: Any): Test {
  let one: (value: Any) => boolean;
  if (typeof query === "string") {
    const wanted = fold(query);
    one = (value) => fold(String(value)).includes(wanted);
  } else if (Array.isArray(query)) {
    const wanted = new Set(query.map(identity));
    one = (value) => wanted.has(identity(value));
  } else if (Object.getPrototypeOf(query) === Object.prototype) {
    const { min, max } = query;
    one = (value) =>
      (isEmpty(min) || compareValues(value, min) >= 0) && (isEmpty(max) || compareValues(value, max) <= 0);
  } else {
    one = (value) => value === query || compareValues(value, query) === 0;
  }
  return (value) => !isEmpty(value) && (Array.isArray(value) ? value.some(one) : one(value));
}

/** 1 for each row that passes every one of `masks`, all of them when there are none. */
export function passAll(count: number, masks: readonly Uint8Array[]): Uint8Array {
  const pass = new Uint8Array(count).fill(1);
  for (const mask of masks) for (let row = 0; row < count; row++) pass[row] &= mask[row];
  return pass;
}

/** The rows a mask lets through, in order. */
export function rowsIn(mask: Uint8Array): Uint32Array {
  let count = 0;
  for (const bit of mask) count += bit;
  const rows = new Uint32Array(count);
  let at = 0;
  for (let row = 0; row < mask.length; row++) if (mask[row]) rows[at++] = row;
  return rows;
}

/** The data as numbered rows. A tree is numbered depth first, so a row's descendants follow it: up to `end`. */
export type Nodes = {
  data: readonly Any[];
  tree?: {
    /** -1 at the top level. */
    parent: Int32Array;
    /** Where the row is among its siblings. */
    place: Uint32Array;
    depth: Uint32Array;
    end: Uint32Array;
  };
};

export function numberRows(
  roots: readonly Any[],
  subRows: ((row: Any) => readonly Any[] | undefined) | undefined,
): Nodes {
  if (!subRows) return { data: roots };
  const data: Any[] = [];
  const parent: number[] = [];
  const place: number[] = [];
  const depth: number[] = [];
  const end: number[] = [];
  const visit = (rows: readonly Any[], above: number, level: number) => {
    rows.forEach((row, at) => {
      const self = data.push(row) - 1;
      parent.push(above);
      place.push(at);
      depth.push(level);
      end.push(0);
      visit(subRows(row) ?? [], self, level + 1);
      end[self] = data.length;
    });
  };
  visit(roots, -1, 0);
  return {
    data,
    tree: {
      parent: Int32Array.from(parent),
      place: Uint32Array.from(place),
      depth: Uint32Array.from(depth),
      end: Uint32Array.from(end),
    },
  };
}

/** Lets through every row above one that passes, so that a match in a tree can be reached. */
export function keepParents(mask: Uint8Array, parent: Int32Array): Uint8Array {
  const kept = mask.slice();
  // A parent's number is lower than its children's, so one pass from the end carries a match to the top.
  for (let row = kept.length - 1; row >= 0; row--) if (kept[row] && parent[row] >= 0) kept[parent[row]] = 1;
  return kept;
}

/** What tells two values apart when they are grouped or counted: two dates of the same instant are one. */
export function identity(value: Any): string | number | bigint | boolean | undefined {
  if (isEmpty(value)) return undefined;
  if (typeof value !== "object") return value;
  return value instanceof Date ? value.toISOString() : JSON.stringify(value);
}

/** Rows that share a value. Its number is one past the data's, in the order of `Arranged.groups`. */
export type Group = {
  id: string;
  /** The column grouped by. */
  column: string;
  value: unknown;
  depth: number;
  /** The rows in it, at the top level of the data, in order. */
  rows: Uint32Array;
  groups: Group[];
};

/** Splits sorted rows into nested groups, one level per column; groups come in the order of their first rows. Values
 * that read the same are one group, 1 and "1" too: its id is what `expanded` holds. */
export function groupRows(
  rows: Uint32Array,
  columns: readonly string[],
  valuesOf: (column: string) => readonly unknown[],
  above = "",
  depth = 0,
): Group[] {
  const [column, ...deeper] = columns;
  if (column === undefined) return [];
  const values = valuesOf(column);
  const members = new Map<string, number[]>();
  for (const row of rows) {
    const key = `${identity(values[row]) ?? ""}`;
    const list = members.get(key);
    if (list) list.push(row);
    else members.set(key, [row]);
  }
  return [...members].map(([key, list]) => {
    const id = `${above}${column}:${key}`;
    const own = Uint32Array.from(list);
    return {
      id,
      column,
      value: key === "" ? undefined : values[list[0]],
      depth,
      rows: own,
      groups: groupRows(own, deeper, valuesOf, `${id}>`, depth + 1),
    };
  });
}

/** What the table's body shows, top to bottom: row numbers, and group numbers from `data.length` on. The rows in
 * `elsewhere` are left out, with what is under them. */
export function arrange(
  sorted: Uint32Array,
  nodes: Nodes,
  roots: readonly (number | Group)[],
  groupNumber: (group: Group) => number,
  isOpen: (number: number) => boolean,
  elsewhere: ReadonlySet<number> = new Set(),
): Uint32Array {
  const { tree } = nodes;
  const shown: number[] = [];
  // Each row's first child and next sibling in sorted order.
  const first = new Int32Array(tree ? nodes.data.length : 0).fill(-1);
  const next = new Int32Array(first.length).fill(-1);
  if (tree)
    for (let at = sorted.length - 1; at >= 0; at--) {
      const row = sorted[at];
      const above = tree.parent[row];
      if (above < 0) continue;
      next[row] = first[above];
      first[above] = row;
    }
  const showRow = (row: number) => {
    if (elsewhere.has(row)) return;
    shown.push(row);
    if (tree && first[row] >= 0 && isOpen(row))
      for (let child = first[row]; child >= 0; child = next[child]) showRow(child);
  };
  const show = (item: number | Group) => {
    if (typeof item === "number") return showRow(item);
    const number = groupNumber(item);
    shown.push(number);
    if (!isOpen(number)) return;
    if (item.groups.length > 0) item.groups.forEach(show);
    else item.rows.forEach(showRow);
  };
  roots.forEach(show);
  return Uint32Array.from(shown);
}

/** How often each value occurs in `rows`, most frequent first; each value of a cell that holds a list counts. */
export function countValues(rows: Uint32Array, values: readonly unknown[]): Map<unknown, number> {
  const counts = new Map<unknown, [value: unknown, count: number]>();
  const add = (value: unknown) => {
    if (isEmpty(value)) return;
    const entry = counts.get(identity(value));
    if (entry) entry[1]++;
    else counts.set(identity(value), [value, 1]);
  };
  for (const row of rows) {
    const value = values[row];
    if (Array.isArray(value)) value.forEach(add);
    else add(value);
  }
  return new Map([...counts.values()].toSorted((a, b) => b[1] - a[1]));
}

/** The smallest and largest value, or undefined when every one is empty. */
export function rangeOf(values: readonly unknown[]): { min: Any; max: Any } | undefined {
  let range: { min: unknown; max: unknown } | undefined;
  for (const value of values) {
    if (isEmpty(value)) continue;
    if (!range) range = { min: value, max: value };
    else if (compareValues(value, range.min) < 0) range.min = value;
    else if (compareValues(value, range.max) > 0) range.max = value;
  }
  return range;
}

// No first value, so that a column of bigints adds up too.
const total = (values: Any[]) => (values.length > 0 ? values.reduce((sum, value) => sum + value) : 0);

/** The ways to sum up a group's values, by name. Empty values are left out, except by `count`. */
export const aggregates: Record<string, (values: Any[]) => unknown> = {
  count: (values) => values.length,
  sum: (values) => total(values.filter((value) => !isEmpty(value))),
  mean: (values) => {
    const given = values.filter((value) => !isEmpty(value));
    // `Number`: a bigint divides only by a bigint, and drops the fraction.
    return given.length > 0 ? Number(total(given)) / given.length : undefined;
  },
  median: (values) => {
    const given = values.filter((value) => !isEmpty(value)).toSorted(compareValues);
    const middle = given.length >> 1;
    if (given.length % 2 === 1 || given.length === 0) return given[middle];
    return Number(given[middle - 1] + given[middle]) / 2;
  },
  min: (values) => rangeOf(values)?.min,
  max: (values) => rangeOf(values)?.max,
  range: (values) => rangeOf(values),
  unique: (values) => [...new Set(values.filter((value) => !isEmpty(value)))],
};
