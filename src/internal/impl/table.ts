// The table's state and the rows it shows, on Solid signals. `.rx` reaches it through ../table.js.
//
// What makes it fast is what it doesn't make. The rows are numbers in typed arrays (./table-data.ts) from the data
// to the page, and a `Row` object exists only for a row that is being shown. Every step is a memo of its own, made
// when something first reads it: a second sort doesn't filter again, a filter's keystroke doesn't sort again, and
// a column nobody sorts, filters or groups by is never read outside the cells that show it.
//
// `Table`, `Column` and `Row` are live views: reading `row.selected` or `column.width` in an equation or in markup
// depends on that and nothing else, and the object itself never changes. A cell reads its value from the app's own
// row (`row.data`), so where the data is an `.rx` source, `people[3].name := "Mira"` changes one text in the page.
import {
  $PROXY,
  createEffect,
  createMemo,
  createSignal,
  deep,
  createRoot,
  getOwner,
  isPending,
  latest,
  runWithOwner,
  snapshot,
  untrack,
  type Accessor,
} from "solid-js";
import { keptRows } from "./list-data.ts";
import { createKeyTest } from "./shared.ts";
import {
  aggregates,
  arrange,
  compareValues,
  countValues,
  defaultTest,
  fold,
  groupRows,
  identity,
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
  type Nodes,
  type Ranks,
} from "./table-data.ts";

// `.rx` has no generics, so a table can't carry its rows' type: a row's data and a cell's value are `any`.
// oxlint-disable-next-line typescript/no-explicit-any
type Any = any;

export type ColumnDef = {
  /** Names the column. Default: `key`. */
  id?: string;
  /** The property of a row that the column shows. */
  key?: string;
  /** The column's value for a row, instead of `key`: what is sorted, filtered, grouped and summed up. */
  value?: (row: Any) => unknown;
  /** The value as text: what a cell shows and the search looks in. Not asked for an empty value, which has none.
   * `row` is undefined for a group's total. */
  text?: (value: Any, row: Any) => string;
  /** Yours: the table only hands these back. */
  header?: Any;
  footer?: Any;
  meta?: Any;
  /** Columns under this one: it is then a heading over them, and nothing else here applies. */
  columns?: readonly ColumnDef[];
  /** Orders two values, or `false`: the column can't be sorted. Default: text as people sort it, or by size. */
  sort?: boolean | ((a: Any, b: Any) => number);
  /** The direction of the first press. Default: "asc". */
  sortFirst?: "asc" | "desc";
  /** Whether a value passes the column's filter, or `false`: the column can't be filtered. Default: by the kind
   * of filter value: text is searched for, a list matches any of its values, `{ min, max }` is a range. */
  filter?: boolean | ((value: Any, query: Any, row: Any) => boolean);
  /** Whether the table's search looks in this column. Default: true. */
  search?: boolean;
  /** What a group's row and `column.total` show: a name, or a function of the values. */
  aggregate?:
    | "count"
    | "sum"
    | "mean"
    | "median"
    | "min"
    | "max"
    | "range"
    | "unique"
    | ((values: Any[]) => unknown);
  /** Pixels. Without a width a column shares what the others leave. */
  width?: number;
  /** Default: 48. */
  minWidth?: number;
  maxWidth?: number;
  /** Whether it can be resized. Default: true. */
  resize?: boolean;
  /** Whether it can be hidden. Default: true. */
  hide?: boolean;
  /** Hidden, or pinned to an edge, from when the column first appears. The table's state decides after that, and from
   * the start when `state` or `defaultState` gives it. */
  hidden?: boolean;
  pin?: "start" | "end";
  align?: "start" | "center" | "end";
  /** Joins the cells of rows that follow each other and hold the same value, which is not empty, into one. The app
   * gives the cell `column.span(row)` as its `rowspan`, and renders none where that is 0. */
  span?: boolean;
};

export type Sort = { id: string; desc: boolean };

/** Everything the user can change. It is plain data: save `table.state`, and give it back as `defaultState`. */
export type TableState = {
  /** The columns sorted by, the most important first. */
  sort: Sort[];
  /** Filter values by column id. */
  filters: Record<string, Any>;
  search: string;
  /** The columns grouped by, outermost first. */
  group: string[];
  /** The ids of the open rows, or `true` for all of them. */
  expanded: string[] | true;
  selected: string[];
  /** From 1. */
  page: number;
  /** Rows on a page; undefined for no pages. */
  pageSize: number | undefined;
  /** Column ids in order; a column that isn't named comes after those that are. */
  order: string[];
  hidden: string[];
  pinned: { start?: string[]; end?: string[] };
  widths: Record<string, number>;
  /** Rows kept at the top and the bottom whatever is sorted, filtered or paged. */
  pinnedRows: { top?: string[]; bottom?: string[] };
};

type Stage = "sort" | "filter" | "group" | "page";

/** Written inline, each option may be a new function whenever the options are read; what it reads stays live. */
export type TableOptions = {
  rows: readonly Any[] | undefined;
  columns: readonly ColumnDef[];
  /** A row's id: selection, expansion and the row's element follow it. Default: `row.id`, or its position. */
  rowId?: (row: Any, position: number) => string | number;
  /** A row's children, for a tree. */
  subRows?: (row: Any) => readonly Any[] | undefined;
  /** State the app holds, with its `on…Change`. What is left out, the table holds. */
  state?: Partial<TableState>;
  defaultState?: Partial<TableState>;
  /** Whether a row can be selected. Default: every row. */
  canSelect?: (row: Any) => boolean;
  /** Whether more than one row can be selected. Default: true. */
  multiple?: boolean;
  /** Whether a row without children opens, to show details the app renders. Default: false. */
  canExpand?: (row: Any) => boolean;
  /** Whether a press with Shift sorts by one more column. Default: true. */
  multiSort?: boolean;
  /** Whether a third press takes the sort away. Default: true. */
  sortRemovable?: boolean;
  /** Finds rows for the search instead of the table's own words-in-any-column. */
  matches?: (row: Any, search: string) => boolean;
  /** Steps done elsewhere, usually on a server: `rows` is shown as it comes. `true`: all four. */
  manual?: boolean | Stage[];
  /** How many rows there are in all, when `rows` is one page of them. */
  rowCount?: number;
  /** What a page is a number of: the rows shown, or the top-level rows, each with all that is open under it. */
  pageBy?: "row" | "root";
  /** Where a column goes while the rows are grouped by it. Default: "first". */
  groupedColumns?: "first" | "stay" | "hide";
  onStateChange?: (state: TableState) => void;
} & {
  [K in keyof TableState as `on${Capitalize<K>}Change`]?: (value: TableState[K]) => void;
};

export type Side = "start" | "end";

/** A cell of the header: a column's own, or a heading over several. */
export type HeaderCell = {
  key: string;
  /** Undefined for a heading over several columns. */
  column: Column | undefined;
  /** The columns at its two sides: the same one, but for a heading. */
  first: Column;
  last: Column;
  header: Any;
  colspan: number;
  rowspan: number;
};
export type HeaderRow = { key: string; cells: HeaderCell[] };

export type Selected = "all" | "some" | "none";

const BLOCK = 64;
const FALLBACK_WIDTH = 150;

const sameItems = (a: ArrayLike<unknown> | undefined, b: ArrayLike<unknown>) => {
  if (!a || a.length !== b.length) return false;
  for (let at = 0; at < a.length; at++) if (a[at] !== b[at]) return false;
  return true;
};
const without = <T>(list: readonly T[] | undefined, item: T) =>
  (list ?? []).filter((other) => other !== item);

function createState(input: Accessor<TableOptions>, memo: Memo) {
  const defaults: TableState = {
    sort: [],
    filters: {},
    search: "",
    group: [],
    expanded: [],
    selected: [],
    pageSize: undefined,
    // After the parts that set it back to 1, for a reset of everything.
    page: 1,
    order: [],
    hidden: [],
    pinned: {},
    widths: {},
    pinnedRows: {},
  };
  const keys = Object.keys(defaults) as (keyof TableState)[];
  const initial = untrack(() => {
    const { columns, defaultState } = input();
    const leaves = leafDefs(columns);
    const pinnedTo = (side: Side) => leaves.filter((def) => def.pin === side).map(columnId);
    return {
      ...defaults,
      hidden: leaves.filter((def) => def.hidden).map(columnId),
      pinned: { start: pinnedTo("start"), end: pinnedTo("end") },
      ...snapshot(defaultState),
    };
  });
  // The value each part of the state is moving to until the next flush: a second change in the same handler
  // starts from the first, not from what is on screen.
  const moving = new Map<keyof TableState, unknown>();
  let isReporting = false;
  const parts = Object.fromEntries(
    keys.map((key) => {
      const [own, setOwn] = createSignal<{ value: unknown; over?: unknown }>({ value: initial[key] });
      const given = memo(() => plain(input().state?.[key]));
      // Rows that a server answers with are computed from the state it is asked for, and hold the options until the
      // answer lands. Until then the change the user has just made is the state, over what the app still says.
      const waiting = memo(() => isPending(input));
      const read = memo(() => {
        const now = given();
        const { value, over } = own();
        return now === undefined || (over === now && waiting()) ? value : now;
      });
      return [key, { read, set: (value: unknown) => setOwn({ value, over: untrack(given) }) }];
    }),
  ) as Any as Record<keyof TableState, { read: Accessor<Any>; set: (value: unknown) => void }>;

  const read = <K extends keyof TableState>(key: K): TableState[K] => parts[key].read();
  const whole = () => Object.fromEntries(keys.map((key) => [key, read(key)])) as TableState;

  const set = <K extends keyof TableState>(
    key: K,
    next: TableState[K] | ((now: TableState[K]) => TableState[K]),
  ): void => {
    const now = (moving.has(key) ? moving.get(key) : untrack(() => read(key))) as TableState[K];
    const value = typeof next === "function" ? next(now) : next;
    if (value === now) return;
    moving.set(key, value);
    parts[key].set(value);
    // Once for a handler's changes: an app that holds the whole state would lose the first to the second.
    if (!isReporting) {
      isReporting = true;
      queueMicrotask(() => {
        isReporting = false;
        untrack(input).onStateChange?.({ ...untrack(whole), ...Object.fromEntries(moving) });
      });
    }
    // In a change of its own: a handler that saves holds its change until the answer lands, and would hold this one.
    queueMicrotask(() => {
      if (moving.get(key) !== value) return;
      moving.delete(key);
      const options = untrack(input) as Any;
      options[`on${key[0].toUpperCase()}${key.slice(1)}Change`]?.(value);
    });
    // Another set of rows starts at its first page.
    if (key === "filters" || key === "search" || key === "group" || key === "pageSize" || key === "sort")
      set("page", 1);
  };
  const reset = (key?: keyof TableState) => {
    for (const each of key ? [key] : keys) set(each, initial[each]);
  };
  /** Columns that weren't there before: hides and pins those whose definitions say so. */
  const known = new Set(untrack(() => leafDefs(input().columns).map(columnId)));
  const meet = (defs: Iterable<ColumnDef>) => {
    const fresh = [...defs].filter((def) => !known.has(columnId(def)));
    for (const def of fresh) known.add(columnId(def));
    // A layout that was put back before the columns came names them already.
    const pins = untrack(() => read("pinned"));
    const named = new Set([...untrack(() => read("hidden")), ...(pins.start ?? []), ...(pins.end ?? [])]);
    const { state, defaultState } = untrack(input);
    const add = <K extends "hidden" | "pinned">(key: K, more: (now: TableState[K]) => TableState[K]) => {
      if (state?.[key] || defaultState?.[key]) return;
      initial[key] = more(initial[key]);
      set(key, more);
    };
    const unnamed = fresh.filter((def) => !named.has(columnId(def)));
    const hidden = unnamed.filter((def) => def.hidden).map(columnId);
    if (hidden.length > 0) add("hidden", (now) => [...now, ...hidden]);
    const pinned = (side: Side) => unnamed.filter((def) => def.pin === side).map(columnId);
    const [start, end] = [pinned("start"), pinned("end")];
    if (start.length + end.length > 0)
      add("pinned", (now) => ({
        start: [...(now.start ?? []), ...start],
        end: [...(now.end ?? []), ...end],
      }));
  };
  return { read, set, reset, whole, meet };
}

type Memo = <T>(compute: () => T, equals?: (a: T, b: T) => boolean) => Accessor<T>;

/** A value held in an `.rx` source is a store, one object changed in place. This follows all of it, and copies it. */
function plain<T>(value: T): T {
  if (value == null || typeof value !== "object" || !(value as Any)[$PROXY]) return value;
  deep(value as object);
  return snapshot(value) as T;
}

const columnId = (def: ColumnDef) => def.id ?? def.key ?? "";
const leafDefs = (defs: readonly ColumnDef[]): ColumnDef[] =>
  defs.flatMap((def) => (def.columns ? leafDefs(def.columns) : [def]));
const valueIn = (def: ColumnDef, row: Any): unknown =>
  def.value ? def.value(row) : row?.[def.key ?? columnId(def)];
function textOf(def: ColumnDef, value: unknown, row: unknown): string {
  if (isEmpty(value)) return "";
  if (def.text) return def.text(value, row);
  return Array.isArray(value) ? value.join(", ") : String(value);
}

/** Something made for each column, when it is first asked for. */
const perColumn = <T>(make: (id: string) => Accessor<T>) => {
  const made = new Map<string, Accessor<T>>();
  return (id: string): T => {
    let read = made.get(id);
    if (!read) made.set(id, (read = make(id)));
    return read();
  };
};

/** Makes a table. `options` stays live: new rows, columns or state reach whatever was computed from them. */
export function createTable(input: Accessor<TableOptions>): Table {
  const owner = createRoot(() => getOwner());
  // Under the table's owner, not whichever computation first asked; idle until read, and again once nothing reads it.
  // `latest`: what the app computed from a write it is still saving is read as it will be. Read plainly it would hold
  // the table's own state with it, and the table would stop answering until the app's server did. In every one, and
  // not only where the options come in: a computation that reads `latest` through another runs again in each action,
  // and one that asks for itself doesn't.
  const memo: Memo = (compute, equals) =>
    runWithOwner(owner, () =>
      createMemo(() => latest(compute), equals ? { lazy: true, equals } : { lazy: true }),
    );
  const option = <K extends keyof TableOptions>(name: K) =>
    memo(
      () => input()[name],
      // A function written where the options are is a new one each time they are read, with the same source, and does
      // the same: what it reads is live.
      (a, b) => a === b || (typeof a === "function" && typeof b === "function" && String(a) === String(b)),
    );
  const options = {
    rows: option("rows"),
    columns: option("columns"),
    rowId: option("rowId"),
    subRows: option("subRows"),
    canSelect: option("canSelect"),
    multiple: option("multiple"),
    canExpand: option("canExpand"),
    matches: option("matches"),
    manual: option("manual"),
    rowCount: option("rowCount"),
    pageBy: option("pageBy"),
    groupedColumns: option("groupedColumns"),
  };
  const state = createState(input, memo);
  const isManual = (stage: Stage) => {
    const manual = options.manual();
    return Array.isArray(manual) ? manual.includes(stage) : manual === true;
  };

  // ---- Data -------------------------------------------------------------------------------------------------
  // A copy of rows held in a store, taken in blocks, and those in blocks of blocks: a write to one row copies its
  // own block again and no other, and nothing depends on more than a few hundred things.
  const block = perColumn((name) => {
    const [from, size] = name.split(":").map(Number);
    return memo((): readonly Any[] => {
      const live = options.rows() ?? [];
      const to = Math.min(from + size, live.length);
      const copies: Any[] = [];
      for (let at = from; at < to; at += size / BLOCK)
        if (size === BLOCK) copies.push(plain(live[at]));
        else for (const copy of block(`${at}:${size / BLOCK}`)) copies.push(copy);
      return copies;
    });
  });
  const raw = memo((): readonly Any[] => {
    const live = options.rows() ?? [];
    if (!(live as Any)[$PROXY] && !live[0]?.[$PROXY]) return live;
    let size = BLOCK;
    while (size < live.length) size *= BLOCK;
    return block(`0:${size}`);
  });
  const nodes = memo(() => numberRows(raw(), options.subRows()));
  const ids = memo(
    () => {
      const rowId = options.rowId();
      return nodes().data.map((row, at) => String(rowId ? rowId(row, at) : (row?.id ?? at)));
    },
    (a, b) => sameItems(a, b),
  );
  const numbers = memo(() => new Map(ids().map((id, number) => [id, number])));
  // One thing for a cell to depend on, however many of these it takes to find its row.
  const source = memo(() => ({
    ids: ids(),
    nodes: nodes(),
    live: options.rows() ?? [],
    subRows: options.subRows(),
  }));
  const liveRow = (from: ReturnType<typeof source>, number: number): Any => {
    const { tree } = from.nodes;
    if (!tree) return from.live[number];
    const above = tree.parent[number];
    const siblings = above < 0 ? from.live : from.subRows?.(liveRow(from, above));
    return siblings?.[tree.place[number]];
  };

  // ---- Columns ----------------------------------------------------------------------------------------------
  const defs = memo(() => new Map(leafDefs(plain(options.columns())).map((def) => [columnId(def), def])));
  createEffect(defs, (now) => state.meet(now.values()));
  const columnObjects = new Map<string, Column>();
  const columnFor = (id: string) => {
    let column = columnObjects.get(id);
    if (!column) columnObjects.set(id, (column = new Column(table, id)));
    return column;
  };
  const allColumns = memo(() => {
    const order = new Map(state.read("order").map((id, at) => [id, at]));
    const last = order.size;
    return [...defs().keys()]
      .toSorted((a, b) => (order.get(a) ?? last) - (order.get(b) ?? last))
      .map(columnFor);
  }, sameItems);
  const columns = memo(() => {
    const hidden = new Set(state.read("hidden"));
    const group = isManual("group") ? [] : state.read("group");
    const place = options.groupedColumns() ?? "first";
    const { start = [], end = [] } = state.read("pinned");
    const shown = allColumns().filter(
      ({ id }) => !hidden.has(id) && !(place === "hide" && group.includes(id)),
    );
    const named = (wanted: string[]) => wanted.flatMap((id) => shown.filter((column) => column.id === id));
    const first = place === "first" ? named(group) : [];
    const pinned = [named(start), named(end)].map((side) => side.filter((column) => !first.includes(column)));
    const rest = shown.filter((column) => !first.includes(column) && !pinned.flat().includes(column));
    // A grouped column is what its rows are read by, so it leads its part of the table, pinned with the others.
    return first.some(({ id }) => start.includes(id))
      ? [...first, ...pinned[0], ...rest, ...pinned[1]]
      : [...pinned[0], ...first, ...rest, ...pinned[1]];
  }, sameItems);
  let lastHeaders: HeaderRow[] | undefined;
  const headers = memo(() => (lastHeaders = headerRows(options.columns(), columns(), lastHeaders)));

  const values = perColumn((id) =>
    memo(
      () => {
        const def = defs().get(id);
        return def ? nodes().data.map((row) => valueIn(def, row)) : [];
      },
      (a, b) => sameItems(a, b),
    ),
  );
  const comparer = (id: string) => {
    const sort = defs().get(id)?.sort;
    return typeof sort === "function" ? sort : compareValues;
  };
  const ranks = perColumn<Ranks>((id) => memo(() => rankValues(values(id), comparer(id))));

  // ---- Which rows, in which order ----------------------------------------------------------------------------
  const sorted = memo(() => {
    let rows: Uint32Array = Uint32Array.from({ length: nodes().data.length }, (_, row) => row);
    if (isManual("sort")) return rows;
    for (const { id, desc } of state.read("sort").toReversed())
      if (defs().has(id)) rows = sortByRank(rows, ranks(id), desc);
    return rows;
  });
  const query = perColumn((id) => memo(() => state.read("filters")[id] as unknown));
  const filterMask = perColumn((id) =>
    memo(() => {
      const wanted = query(id);
      const def = defs().get(id);
      if (!def || !isFiltering(wanted)) return undefined;
      const own = def.filter;
      const test =
        typeof own === "function" ? (value: Any, row: Any) => own(value, wanted, row) : defaultTest(wanted);
      const { data } = nodes();
      return Uint8Array.from(values(id), (value, row) => (test(value, data[row]) ? 1 : 0));
    }),
  );
  // What the search looks in: a row's texts, one string for each row.
  const searched = memo(() => {
    const texts = nodes().data.map(() => "");
    for (const [id, def] of defs())
      if (def.search !== false)
        values(id).forEach((value, row) => {
          texts[row] += `${textOf(def, value, nodes().data[row])}\n`;
        });
    return texts.map(fold);
  });
  const searchMask = memo(() => {
    const search = state.read("search").trim();
    if (search === "") return undefined;
    const matches = options.matches();
    if (matches) return Uint8Array.from(nodes().data, (row) => (matches(row, search) ? 1 : 0));
    const words = fold(search).split(/\s+/);
    return Uint8Array.from(searched(), (text) => (words.every((word) => text.includes(word)) ? 1 : 0));
  });
  /** Which rows pass the search and every filter, leaving out the one of the column `except`. */
  const passing = (except?: string) => {
    const { data, tree } = nodes();
    const masks: Uint8Array[] = [];
    if (!isManual("filter")) {
      const search = searchMask();
      if (search) masks.push(search);
      for (const id of Object.keys(state.read("filters"))) {
        const mask = id === except ? undefined : filterMask(id);
        if (mask) masks.push(mask);
      }
    }
    const pass = passAll(data.length, masks);
    return tree && masks.length > 0 ? keepParents(pass, tree.parent) : pass;
  };
  const facetRows = perColumn((id) => memo(() => rowsIn(passing(id))));
  const kept = memo(() => {
    const mask = passing();
    return sorted().filter((row) => mask[row] === 1);
  });

  // ---- Groups ------------------------------------------------------------------------------------------------
  const groupColumns = memo(() => {
    if (isManual("group")) return [];
    return state.read("group").filter((id) => defs().has(id));
  }, sameItems);
  const topLevel = memo(() => {
    const { tree } = nodes();
    return tree ? kept().filter((row) => tree.parent[row] < 0) : kept();
  });
  const totals = new WeakMap<object, Map<string, unknown>>();
  /** A column summed up over `rows`, worked out once for each set of rows, when something first shows it. */
  const total = (rows: Uint32Array, id: string): unknown => {
    const aggregate = defs().get(id)?.aggregate;
    if (!aggregate) return undefined;
    const of = values(id);
    let known = totals.get(rows);
    if (!known) totals.set(rows, (known = new Map()));
    const entry = known.get(id) as { of: unknown; aggregate: unknown; value: unknown } | undefined;
    if (entry && entry.of === of && entry.aggregate === aggregate) return entry.value;
    const sumUp = typeof aggregate === "function" ? aggregate : aggregates[aggregate];
    const value = sumUp(Array.from(rows, (row) => of[row]));
    known.set(id, { of, aggregate, value });
    return value;
  };
  const valueOf = (group: Group, id: string) => (id === group.column ? group.value : total(group.rows, id));
  const grouped = memo(() => {
    const by = groupColumns();
    if (by.length === 0) return undefined;
    const rules = isManual("sort") ? [] : state.read("sort");
    const ordered = (groups: Group[]): Group[] =>
      groups
        .toSorted((a, b) => {
          for (const { id, desc } of rules) {
            const [x, y] = [valueOf(a, id), valueOf(b, id)];
            if (isEmpty(x) || isEmpty(y)) {
              if (isEmpty(x) !== isEmpty(y)) return isEmpty(x) ? 1 : -1;
              continue;
            }
            const order = comparer(id)(x, y);
            if (order !== 0) return desc ? -order : order;
          }
          return 0;
        })
        .map((group) => Object.assign(group, { groups: ordered(group.groups) }));
    const roots = ordered(groupRows(topLevel(), by, values));
    const all: Group[] = [];
    const collect = (group: Group) => {
      all.push(group);
      group.groups.forEach(collect);
    };
    roots.forEach(collect);
    const first = nodes().data.length;
    return {
      roots,
      all,
      numbers: new Map(all.map((group, at) => [group, first + at])),
      byId: new Map(all.map((group) => [group.id, group])),
    };
  });
  const idAt = (number: number) => {
    const { length } = nodes().data;
    return number < length ? ids()[number] : grouped()!.all[number - length].id;
  };

  // ---- What the body shows -----------------------------------------------------------------------------------
  const openIds = memo(() => {
    const expanded = state.read("expanded");
    return expanded === true ? undefined : new Set(expanded);
  });
  const isOpen = (id: string) => openIds()?.has(id) ?? true;
  const pinnedRows = (side: "top" | "bottom") =>
    (state.read("pinnedRows")[side] ?? []).flatMap((id) => numbers().get(id) ?? []);
  /** Shown apart from the body. A group's total and its checkbox still count them. */
  const pinned = memo(() => new Set([...pinnedRows("top"), ...pinnedRows("bottom")]));
  const roots = memo((): ArrayLike<number | Group> => {
    const { roots: groups } = grouped() ?? {};
    if (groups) return groups;
    return pinned().size > 0 ? topLevel().filter((row) => !pinned().has(row)) : topLevel();
  });
  const byRoot = () => options.pageBy() === "root";
  const shownOf = (items: ArrayLike<number | Group>) => {
    const { tree } = nodes();
    if (!tree && !grouped()) return items as Uint32Array;
    return arrange(
      kept(),
      nodes(),
      Array.from(items),
      (group) => grouped()!.numbers.get(group)!,
      (number) => isOpen(idAt(number)),
      pinned(),
    );
  };
  const pageSize = () => state.read("pageSize");
  /** Every row the body would show without pages. */
  const body = memo(() => shownOf(roots()));
  const paged = () => (byRoot() ? roots() : body());
  const pageCount = memo(() => {
    const size = pageSize();
    if (!size) return 1;
    const count = isManual("page") ? (options.rowCount() ?? raw().length) : paged().length;
    return Math.max(1, Math.ceil(count / size));
  });
  // Held inside the pages there are: rows that go away can take the last page with them.
  const page = memo(() => Math.min(Math.max(1, state.read("page")), pageCount()));
  const onPage = memo((): Uint32Array => {
    const size = pageSize();
    if (!size || isManual("page")) return body();
    const from = (page() - 1) * size;
    if (!byRoot()) return body().subarray(from, from + size);
    return shownOf(Array.prototype.slice.call(roots(), from, from + size) as (number | Group)[]);
  });
  // Where each row is among all that the body shows, for `aria-rowindex`.
  const places = memo(() => {
    const place = new Uint32Array(nodes().data.length + (grouped()?.all.length ?? 0));
    const from = isManual("page") && !byRoot() ? (page() - 1) * (pageSize() ?? 0) : 0;
    body().forEach((number, at) => (place[number] = from + at + 1));
    return place;
  });
  /** Where a row is on the page, from 0; -1 when it isn't. */
  const placeOnPage = (id: string) => {
    const number = table.internals.numberOf(id, -1);
    const [first] = onPage();
    if (number < 0 || first === undefined || places()[number] === 0) return -1;
    const at = places()[number] - places()[first];
    return at < onPage().length ? Math.max(at, -1) : -1;
  };
  /** `Row` objects for some of the body's rows, each the same object for as long as its row stays among them. */
  const rowObjects = (list: Accessor<ArrayLike<number>>): Accessor<Row[]> => {
    let before = new Map<string, Row>();
    return memo(() => {
      const next = new Map<string, Row>();
      const rows = Array.from(list(), (number) => {
        const id = idAt(number);
        const row = before.get(id) ?? new Row(table, id, number);
        next.set(id, row);
        return row;
      });
      before = next;
      return rows;
    }, sameItems);
  };
  const rows = rowObjects(onPage);
  // A window's rows are the ones rendered, so a joined cell starts again at the first of them. Not in a signal, which
  // would hold it back until after the first render; the signal says that it changed.
  let windowRows: Accessor<Row[]> | undefined;
  const [windowChange, setWindowChange] = createSignal(0, { ownedWrite: true });
  const windowed = () => (windowChange(), windowRows);
  const rendered = () => (windowed() ?? rows)();
  const spans = perColumn((id) =>
    memo(() => {
      const covers = new Map<string, number>();
      const column = columnFor(id);
      let start: { id: string; key: unknown; place: number } | undefined;
      for (const row of rendered()) {
        const { place } = row;
        const key = row.group ? undefined : identity(column.value(row));
        const count = start ? covers.get(start.id)! : 0;
        // Not across a gap: a window keeps the row that has focus, away from the others.
        const joins = key !== undefined && start?.key === key && place === start.place + count;
        if (joins) covers.set(start!.id, count + 1);
        else start = { id: row.id, key, place };
        covers.set(row.id, joins ? 0 : 1);
        // Nor across what an open row shows under it.
        if (row.expanded) start = undefined;
      }
      return covers;
    }),
  );
  const topRows = rowObjects(() => pinnedRows("top"));
  const bottomRows = rowObjects(() => pinnedRows("bottom"));

  // ---- Selection ---------------------------------------------------------------------------------------------
  const selected = memo(() => new Set(state.read("selected")));
  const isSelected = createKeyTest(() => state.read("selected"));
  const isMultiple = () => options.multiple() ?? true;
  /** Those that can be selected, of rows and all that is under them: in a tree its descendants, in a group its rows. */
  const members = (list: Iterable<number>): number[] => {
    const { data, tree } = nodes();
    const canSelect = options.canSelect();
    const all: number[] = [];
    const add = (number: number) => {
      const end = tree ? tree.end[number] : number + 1;
      for (let row = number; row < end; row++) if (!canSelect || canSelect(data[row])) all.push(row);
    };
    for (const number of list) {
      if (number < data.length) add(number);
      else grouped()!.all[number - data.length].rows.forEach(add);
    }
    return all;
  };
  const howMany = (list: () => Iterable<number>): Selected => {
    const chosen = selected();
    if (chosen.size === 0) return "none";
    const known = ids();
    let [some, all] = [false, true];
    for (const number of list()) {
      if (chosen.has(known[number])) some = true;
      else all = false;
      if (some && !all) return "some";
    }
    return some ? "all" : "none";
  };
  /** The rows a "select all" box stands for: what passes the filters, or what the page shows of it. */
  const selectable = (scope: "all" | "page"): Uint32Array => {
    const { data } = nodes();
    const canSelect = options.canSelect();
    const list = scope === "all" ? kept() : onPage().filter((number) => number < data.length);
    return canSelect ? list.filter((number) => canSelect(data[number])) : list;
  };
  const selection = {
    all: memo(() => howMany(() => selectable("all"))),
    page: memo(() => howMany(() => selectable("page"))),
  };
  const selectRows = (list: Iterable<number>, on: boolean) =>
    state.set("selected", (now) => {
      const next = new Set(now);
      const { tree } = nodes();
      const known = ids();
      for (const number of list) {
        if (on) next.add(known[number]);
        // A row that isn't whole any more isn't selected either, nor is any above it.
        else for (let row = number; row >= 0; row = tree?.parent[row] ?? -1) next.delete(known[row]);
      }
      return next.size === now.length && now.every((id) => next.has(id)) ? now : [...next];
    });
  let anchor: string | undefined;
  const [resizing, setResizing] = createSignal<{ id: string; width: number } | undefined>(undefined);

  const table: Table = {
    get rows() {
      return rows();
    },
    get topRows() {
      return topRows();
    },
    get bottomRows() {
      return bottomRows();
    },
    get columns() {
      return columns();
    },
    get allColumns() {
      return allColumns();
    },
    get headers() {
      return headers();
    },
    get count() {
      return isManual("page") ? (options.rowCount() ?? raw().length) : body().length;
    },
    get groupedBy() {
      return groupColumns();
    },
    get nested() {
      return Boolean(options.subRows() ?? options.canExpand());
    },
    get filteredCount() {
      return isManual("filter") || isManual("page") ? (options.rowCount() ?? raw().length) : kept().length;
    },
    get page() {
      return page();
    },
    get pageCount() {
      return pageCount();
    },
    get width() {
      let sum = 0;
      for (const { width } of columns()) {
        if (width === undefined) return undefined;
        sum += width;
      }
      return sum;
    },
    get selection() {
      return selection.all();
    },
    get pageSelection() {
      return selection.page();
    },
    get rowCount() {
      return windowed() ? headers().length + table.count : undefined;
    },
    get multiple() {
      return isMultiple();
    },
    get selectedRows() {
      return state.read("selected").flatMap((id) => {
        const number = numbers().get(id);
        return number === undefined ? [] : [liveRow(source(), number)];
      });
    },
    get state() {
      return state.whole();
    },
    set: state.set,
    reset: state.reset,
    column: columnFor,
    row: (id) => new Row(table, id, -1),
    setFilter: (id, wanted) =>
      state.set("filters", (now) => {
        const { [id]: _, ...rest } = now;
        return isFiltering(wanted) ? { ...rest, [id]: wanted } : rest;
      }),
    selectAll: (on, scope = "all") =>
      untrack(() => {
        if (isMultiple() || !on) selectRows(selectable(scope), on);
      }),
    internals: {
      memo,
      state,
      options,
      source,
      liveRow,
      defs,
      values,
      facetRows,
      groupColumns,
      grouped,
      isSelected,
      places,
      onPage,
      placeOnPage,
      idAt,
      rowObjects,
      rendered,
      setWindow: (next) => {
        windowRows = next;
        setWindowChange((now) => now + 1);
        return () => {
          if (windowRows !== next) return;
          windowRows = undefined;
          setWindowChange((now) => now + 1);
        };
      },
      span: (id, row) => (defs().get(id)?.span ? (spans(id).get(row) ?? 1) : 1),
      topLevel,
      total,
      isOpen,
      toggleOpen: (id, on) =>
        state.set("expanded", (now) => {
          if (now !== true) return on ? [...without(now, id), id] : without(now, id);
          if (on) return true;
          // Every row but this one: they have to be named now.
          return untrack(() => {
            const { data, tree } = nodes();
            const canExpand = options.canExpand();
            const open = data.flatMap((row, number) =>
              (tree && tree.end[number] > number + 1) || canExpand?.(row) ? ids()[number] : [],
            );
            return without([...(grouped()?.byId.keys() ?? []), ...open], id);
          });
        }),
      sortOptions: () => untrack(input),
      selectedIn: (number) => howMany(() => members([number])),
      canSelect: (number) => {
        if (isMultiple()) return !options.canSelect() || members([number]).length > 0;
        const row = nodes().data[number];
        return number < nodes().data.length && (options.canSelect()?.(row) ?? true);
      },
      select: (id, number, on, extend) => {
        untrack(() => {
          const shown = onPage();
          const from = extend ? shown.findIndex((other) => idAt(other) === anchor) : -1;
          const to = shown.indexOf(number);
          anchor = id;
          if (!isMultiple()) state.set("selected", on ? [id] : []);
          else if (from >= 0 && to >= 0)
            selectRows(members(shown.subarray(Math.min(from, to), Math.max(from, to) + 1)), on);
          else selectRows(members([number]), on);
        });
      },
      numberOf: (id, hint) => {
        const { ids: known } = source();
        if (known[hint] === id) return hint;
        // Groups first: finding a row by its id means indexing every row's, which nothing else here needs.
        const { byId, numbers: groupNumbers } = grouped() ?? {};
        const group = byId?.get(id);
        return group ? groupNumbers!.get(group)! : (numbers().get(id) ?? -1);
      },
      get windowed() {
        return windowed() !== undefined;
      },
      resizing,
      setResizing: (next) => void setResizing(next),
    },
  };
  return table;
}

/** The header's rows: a heading spans the columns under it that are side by side, and a column with fewer headings
 * above it reaches down to the last row, so that no cell is left empty. */
function headerRows(
  defs: readonly ColumnDef[],
  columns: Column[],
  before: HeaderRow[] | undefined,
): HeaderRow[] {
  const above = new Map<string, ColumnDef[]>();
  const visit = (list: readonly ColumnDef[], path: ColumnDef[]) => {
    for (const def of list) {
      if (def.columns) visit(def.columns, [...path, def]);
      else above.set(columnId(def), path);
    }
  };
  visit(defs, []);
  const pathOf = (column: Column) => above.get(column.id) ?? [];
  const height = Math.max(1, ...columns.map((column) => pathOf(column).length + 1));
  const rows = Array.from({ length: height }, (_, level): HeaderRow => {
    const cells: HeaderCell[] = [];
    let last: { def: ColumnDef; pinned: Side | undefined } | undefined;
    for (const column of columns) {
      const path = pathOf(column);
      const def = path[level];
      if (def && last?.def === def && last.pinned === column.pinned) {
        const cell = cells[cells.length - 1];
        cell.colspan++;
        cell.last = column;
        continue;
      }
      last = def && { def, pinned: column.pinned };
      if (def)
        cells.push({
          key: `${columnId(def)}:${column.id}`,
          column: undefined,
          first: column,
          last: column,
          header: def.header,
          colspan: 1,
          rowspan: 1,
        });
      else if (path.length === level)
        cells.push({
          key: column.id,
          column,
          first: column,
          last: column,
          header: column.def.header,
          colspan: 1,
          rowspan: height - level,
        });
    }
    return { key: `${level}`, cells: keptRows(cells, before?.[level]?.cells) };
  });
  return keptRows(rows, before);
}

type Internals = {
  memo: Memo;
  state: ReturnType<typeof createState>;
  options: {
    subRows: Accessor<TableOptions["subRows"]>;
    canExpand: Accessor<TableOptions["canExpand"]>;
    canSelect: Accessor<TableOptions["canSelect"]>;
  };
  source: Accessor<{ ids: string[]; nodes: Nodes; live: readonly Any[]; subRows: TableOptions["subRows"] }>;
  liveRow: (from: ReturnType<Internals["source"]>, number: number) => Any;
  defs: Accessor<Map<string, ColumnDef>>;
  values: (id: string) => readonly unknown[];
  facetRows: (id: string) => Uint32Array;
  groupColumns: Accessor<string[]>;
  isSelected: (id: string) => boolean;
  grouped: Accessor<{ all: Group[] } | undefined>;
  places: Accessor<Uint32Array>;
  /** Where a row is on the page, from 0; -1 when it isn't. */
  placeOnPage: (id: string) => number;
  idAt: (number: number) => string;
  onPage: Accessor<Uint32Array>;
  /** The `Row` objects for a list of row numbers. Call it once for a list: it remembers the ones it made. */
  rowObjects: (list: Accessor<ArrayLike<number>>) => Accessor<Row[]>;
  /** The rows in the document: the table's, or its window's. */
  rendered: Accessor<Row[]>;
  /** Gives the choice of rows to a window. Call what it returns when the window goes. */
  setWindow: (rows: Accessor<Row[]>) => () => void;
  span: (column: string, row: string) => number;
  topLevel: Accessor<Uint32Array>;
  total: (rows: Uint32Array, id: string) => unknown;
  isOpen: (id: string) => boolean;
  toggleOpen: (id: string, on: boolean) => void;
  sortOptions: () => TableOptions;
  /** How many of the rows in a group, or under a row, are selected. */
  selectedIn: (number: number) => Selected;
  canSelect: (number: number) => boolean;
  select: (id: string, number: number, on: boolean, extend: boolean) => void;
  numberOf: (id: string, hint: number) => number;
  /** Whether createTableWindow chooses the rows. */
  readonly windowed: boolean;
  resizing: Accessor<{ id: string; width: number } | undefined>;
  setResizing: (next: { id: string; width: number } | undefined) => void;
};

export type Table = {
  /** The rows to render: those of the page, or all of them without a `pageSize`. */
  readonly rows: Row[];
  readonly topRows: Row[];
  readonly bottomRows: Row[];
  /** The visible columns, in the order they are shown: pinned to the start, the rest, pinned to the end. */
  readonly columns: Column[];
  /** Every column, hidden ones too: for a list of columns to show and hide. */
  readonly allColumns: Column[];
  readonly headers: HeaderRow[];
  /** How many rows the body has over all pages, groups' rows included. */
  readonly count: number;
  /** How many of the data's rows pass the search and the filters. */
  readonly filteredCount: number;
  /** The current page, from 1, held inside the pages there are. */
  readonly page: number;
  readonly pageCount: number;
  /** The columns the rows are grouped by here: none when a server groups them. */
  readonly groupedBy: string[];
  /** Whether your rows can have something under them: a tree, or details. */
  readonly nested: boolean;
  /** The columns' widths added up, once every column has one. */
  readonly width: number | undefined;
  /** How many of the rows that pass the filters are selected, and of those on the page. */
  readonly selection: Selected;
  readonly pageSelection: Selected;
  /** Whether more than one row can be selected. */
  readonly multiple: boolean;
  /** For `aria-rowcount`: set while only the rows in view are rendered, which can't be counted. */
  readonly rowCount: number | undefined;
  /** The selected rows' data, in the order they were selected. Rows no longer in the data are left out. */
  readonly selectedRows: Any[];
  readonly state: TableState;
  set<K extends keyof TableState>(
    key: K,
    next: TableState[K] | ((now: TableState[K]) => TableState[K]),
  ): void;
  /** Puts a part of the state, or all of it, back to how the table started. */
  reset(key?: keyof TableState): void;
  column(id: string): Column;
  row(id: string): Row;
  /** Filters by a column. An empty value (`undefined`, `""`, `[]`) takes the filter away. */
  setFilter(id: string, value: unknown): void;
  selectAll(on: boolean, scope?: "all" | "page"): void;
  /** For this module's neighbours and classes, not for apps. */
  internals: Internals;
};

export class Column {
  readonly id: string;
  readonly table: Table;
  constructor(table: Table, id: string) {
    this.table = table;
    this.id = id;
  }
  get #in() {
    return this.table.internals;
  }
  get #state() {
    return this.table.internals.state;
  }
  /** The definition the column was made from. */
  get def(): ColumnDef {
    return this.#in.defs().get(this.id) ?? {};
  }
  get header(): Any {
    return this.def.header;
  }
  /** The column's value for a row; for a group's row, the group's value or the column summed up over it. */
  value(row: Row): Any {
    const { group } = row;
    if (!group) return valueIn(this.def, row.data);
    return group.column === this.id ? group.value : this.#in.total(group.rows, this.id);
  }
  /** The value as text. */
  text(row: Row): string {
    return textOf(this.def, this.value(row), row.group ? undefined : row.data);
  }
  /** For a column with `span`: how many rows the cell covers, or 0 where the cell above covers it. */
  span(row: Row): number {
    return this.#in.span(this.id, row.id);
  }

  get canSort(): boolean {
    return this.def.sort !== false && !this.def.columns;
  }
  get sorted(): "asc" | "desc" | undefined {
    const rule = this.#state.read("sort").find(({ id }) => id === this.id);
    return rule && (rule.desc ? "desc" : "asc");
  }
  /** Its place among the columns sorted by, from 1; undefined when it is the only one or not sorted. */
  get sortPlace(): number | undefined {
    const rules = this.#state.read("sort");
    const at = rules.findIndex(({ id }) => id === this.id);
    return at < 0 || rules.length < 2 ? undefined : at + 1;
  }
  /** Sorts by this column alone, or, with `add`, by it after those already sorted by. */
  sortBy(direction: "asc" | "desc" | undefined, add = false): void {
    if (!this.canSort) return;
    const rule = direction && { id: this.id, desc: direction === "desc" };
    this.#state.set("sort", (now) => {
      if (!add) return rule ? [rule] : [];
      const at = now.findIndex(({ id }) => id === this.id);
      if (!rule) return now.filter(({ id }) => id !== this.id);
      return at < 0 ? [...now, rule] : now.with(at, rule);
    });
  }
  /** What a press on the header does: one direction, the other, then none. */
  toggleSort(add = false): void {
    const { sortRemovable = true, multiSort = true } = this.#in.sortOptions();
    const { first, now } = untrack(() => ({ first: this.def.sortFirst ?? "asc", now: this.sorted }));
    const other = first === "asc" ? "desc" : "asc";
    this.sortBy(
      now === undefined ? first : now === first ? other : sortRemovable ? undefined : first,
      add && multiSort,
    );
  }

  get canFilter(): boolean {
    return this.def.filter !== false && !this.def.columns;
  }
  /** The column's filter value; undefined when it isn't filtered. */
  get filter(): Any {
    return this.#state.read("filters")[this.id];
  }
  setFilter(value: unknown): void {
    this.table.setFilter(this.id, value);
  }
  /** Its values and how often each occurs, most frequent first, in the rows that every other filter lets through:
   * the choices for a filter. */
  get counts(): Map<Any, number> {
    return countValues(this.#in.facetRows(this.id), this.#in.values(this.id));
  }
  /** Its smallest and largest value in those same rows. */
  get range(): { min: Any; max: Any } | undefined {
    const values = this.#in.values(this.id);
    return rangeOf(Array.from(this.#in.facetRows(this.id), (row) => values[row]));
  }
  /** The column summed up (`aggregate`) over every row that passes the filters, at the top level of a tree: for a
   * footer. */
  get total(): Any {
    return this.#in.total(this.#in.topLevel(), this.id);
  }

  get canHide(): boolean {
    return this.def.hide !== false;
  }
  get visible(): boolean {
    return !this.#state.read("hidden").includes(this.id);
  }
  toggle(on = !untrack(() => this.visible)): void {
    if (this.canHide || on)
      this.#state.set("hidden", (now) => (on ? without(now, this.id) : [...without(now, this.id), this.id]));
  }
  /** Moves the column by a number of places, among the columns pinned as it is. */
  move(by: number): void {
    untrack(() => {
      const { pinned } = this;
      const beside = this.table.columns.filter((column) => column.pinned === pinned).map(({ id }) => id);
      const from = beside.indexOf(this.id);
      const to = Math.min(Math.max(from + by, 0), beside.length - 1);
      if (from < 0 || from === to) return;
      const next = beside.toSpliced(from, 1).toSpliced(to, 0, this.id);
      // The others keep their places, hidden ones too; the ones beside this one take theirs in the new order.
      let at = 0;
      const placed = (ids: string[]) => ids.map((id) => (beside.includes(id) ? next[at++] : id));
      if (pinned) this.#state.set("pinned", (now) => ({ ...now, [pinned]: placed(now[pinned] ?? []) }));
      else this.#state.set("order", placed(this.table.allColumns.map(({ id }) => id)));
    });
  }

  get pinned(): Side | undefined {
    const { start, end } = this.#state.read("pinned");
    return start?.includes(this.id) ? "start" : end?.includes(this.id) ? "end" : undefined;
  }
  pin(side: Side | undefined): void {
    this.#state.set("pinned", ({ start, end }) => ({
      start: side === "start" ? [...without(start, this.id), this.id] : without(start, this.id),
      end: side === "end" ? [this.id, ...without(end, this.id)] : without(end, this.id),
    }));
  }
  /** For a pinned column: how far from its edge it stays, in pixels. */
  get offset(): number | undefined {
    const { pinned } = this;
    if (!pinned) return undefined;
    const beside = this.table.columns.filter((column) => column.pinned === pinned);
    const at = beside.indexOf(this);
    const outer = pinned === "start" ? beside.slice(0, at) : beside.slice(at + 1);
    return outer.reduce((sum, { width }) => sum + (width ?? FALLBACK_WIDTH), 0);
  }
  /** Whether it is the pinned column that the others scroll under: the one to draw a shadow on. */
  get pinnedEdge(): boolean {
    const { pinned } = this;
    if (!pinned) return false;
    const { columns } = this.table;
    return columns[columns.indexOf(this) + (pinned === "start" ? 1 : -1)]?.pinned !== pinned;
  }

  get canResize(): boolean {
    return this.def.resize !== false;
  }
  get resizing(): boolean {
    return this.#in.resizing()?.id === this.id;
  }
  /** In pixels; undefined for a column that shares what the others leave. */
  get width(): number | undefined {
    const drag = this.#in.resizing();
    if (drag?.id === this.id) return drag.width;
    return this.#state.read("widths")[this.id] ?? this.def.width ?? (this.pinned && FALLBACK_WIDTH);
  }
  get minWidth(): number {
    return this.def.minWidth ?? 48;
  }
  get maxWidth(): number {
    return this.def.maxWidth ?? Infinity;
  }
  /** `undefined` puts the width back to the definition's. */
  setWidth(width: number | undefined): void {
    this.#state.set("widths", (now) => {
      const { [this.id]: _, ...rest } = now;
      return width === undefined ? rest : { ...rest, [this.id]: this.clampWidth(width) };
    });
  }
  clampWidth(width: number): number {
    return Math.round(Math.min(Math.max(width, this.minWidth), this.maxWidth));
  }

  get grouped(): boolean {
    return this.#state.read("group").includes(this.id);
  }
  toggleGroup(on = !untrack(() => this.grouped)): void {
    this.#state.set("group", (now) => (on ? [...without(now, this.id), this.id] : without(now, this.id)));
  }
}

export class Row {
  readonly id: string;
  readonly table: Table;
  #number: number;
  constructor(table: Table, id: string, number: number) {
    this.table = table;
    this.id = id;
    this.#number = number;
  }
  get #in() {
    return this.table.internals;
  }
  /** The row's number in the data (./table-data.ts), a group's past the end of it, or -1 once it is gone. */
  get number(): number {
    const { nodes } = this.#in.source();
    if (this.#number >= nodes.data.length) return this.#in.numberOf(this.id, -1);
    return (this.#number = this.#in.numberOf(this.id, this.#number));
  }
  /** Your row, as it is in the data: undefined for a group's row. */
  get data(): Any {
    const source = this.#in.source();
    const { number } = this;
    return number < 0 || number >= source.nodes.data.length ? undefined : this.#in.liveRow(source, number);
  }
  /** For the row of a group: what it groups. */
  get group(): Group | undefined {
    const { length } = this.#in.source().nodes.data;
    const { number } = this;
    return number < length ? undefined : this.#in.grouped()?.all[number - length];
  }
  /** How deep the row is under groups and parents, from 0. */
  get depth(): number {
    const { group } = this;
    if (group) return group.depth;
    return this.#in.groupColumns().length + (this.#in.source().nodes.tree?.depth[this.number] ?? 0);
  }
  /** Its place among all the rows of the body, from 1. */
  get place(): number {
    return this.#in.places()[this.number] ?? 0;
  }

  /** For `aria-rowindex`, the header's rows counted too: set while only the rows in view are rendered. */
  get rowIndex(): number | undefined {
    return this.#in.windowed ? this.table.headers.length + this.place : undefined;
  }

  /** A group is selected when all of its rows are, and so is a parent that can't be selected itself. */
  get selected(): boolean {
    const { number } = this;
    if (number < 0) return false;
    if (this.#in.isSelected(this.id)) return true;
    if (!this.hasSubRows || (!this.group && (this.#in.options.canSelect()?.(this.data) ?? true)))
      return false;
    return this.#in.selectedIn(number) === "all";
  }
  /** Not selected itself, but some of what is under it is. */
  get someSelected(): boolean {
    const { number } = this;
    return number >= 0 && this.hasSubRows && !this.selected && this.#in.selectedIn(number) === "some";
  }
  get canSelect(): boolean {
    const { number } = this;
    return number >= 0 && this.#in.canSelect(number);
  }
  /** Selects the row and what is under it, or, with `extend`, every row from the last one toggled to this one. */
  toggleSelected(on = !untrack(() => this.selected), extend = false): void {
    if (untrack(() => this.canSelect))
      this.#in.select(
        this.id,
        untrack(() => this.number),
        on,
        extend,
      );
  }

  get hasSubRows(): boolean {
    const { number } = this;
    const { nodes } = this.#in.source();
    return number >= nodes.data.length || (nodes.tree?.end[number] ?? 0) > number + 1;
  }
  get canExpand(): boolean {
    return this.hasSubRows || (this.#in.options.canExpand()?.(this.data) ?? false);
  }
  get expanded(): boolean {
    return this.#in.isOpen(this.id) && this.canExpand;
  }
  toggleExpanded(on = !untrack(() => this.expanded)): void {
    this.#in.toggleOpen(this.id, on);
  }

  get pinned(): "top" | "bottom" | undefined {
    const { top, bottom } = this.#in.state.read("pinnedRows");
    return top?.includes(this.id) ? "top" : bottom?.includes(this.id) ? "bottom" : undefined;
  }
  pin(side: "top" | "bottom" | undefined): void {
    this.#in.state.set("pinnedRows", ({ top, bottom }) => ({
      top: side === "top" ? [...without(top, this.id), this.id] : without(top, this.id),
      bottom: side === "bottom" ? [...without(bottom, this.id), this.id] : without(bottom, this.id),
    }));
  }
}

/** A filter value as an input shows it. */
export function filterText(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}
