// The table on Solid signals, without `.rx`: what a computation that reads it sees, and what it doesn't redo.
import { action, createEffect, createMemo, createRoot, createSignal, createStore, flush } from "solid-js";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createTable, type ColumnDef, type Table, type TableOptions, type TableState } from "./table.ts";

type Person = { id: string; name: string; age: number | null; team: string };
const people: Person[] = [
  { id: "a", name: "Mira", age: 41, team: "north" },
  { id: "b", name: "Otto", age: 23, team: "south" },
  { id: "c", name: "Ines", age: 35, team: "north" },
  { id: "d", name: "Aldo", age: 58, team: "south" },
  { id: "e", name: "Bea", age: 29, team: "north" },
];
const columns: ColumnDef[] = [
  { key: "name", header: "Name" },
  { key: "age", header: "Age", aggregate: "sum" },
  { key: "team", header: "Team" },
];
const files = [
  {
    id: "src",
    size: 3,
    sub: [
      { id: "a.ts", size: 1 },
      { id: "lib", size: 2, sub: [{ id: "b.ts", size: 9 }] },
    ],
  },
  { id: "docs", size: 7, sub: [{ id: "x.md", size: 5 }] },
  { id: "readme", size: 5 },
];
const tree: Partial<TableOptions> = {
  rows: files,
  columns: [{ key: "id" }, { key: "size" }],
  subRows: (row) => row.sub,
};

// The `on…Change` handlers run in a microtask of their own.
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
  flush();
};

let dispose = () => {};
let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn");
  error = vi.spyOn(console, "error");
});
afterEach(() => {
  dispose();
  // Solid reports a misuse of its graph on the console.
  const reported = [...warn.mock.calls, ...error.mock.calls];
  vi.restoreAllMocks();
  // oxlint-disable-next-line vitest/no-standalone-expect -- the hook runs inside each test, which is the point
  expect(reported).toEqual([]);
});

// A table, and what markup would keep reading from it. `runs` counts how often its rows were asked for again.
function setup(more: Partial<TableOptions> | (() => Partial<TableOptions>) = {}) {
  return createRoot((d) => {
    dispose = d;
    const extra = typeof more === "function" ? more : () => more;
    const table = createTable(() => ({ rows: people, columns, ...extra() }));
    let runs = 0;
    const ids = createMemo(() => {
      runs++;
      return table.rows.map((row) => row.id);
    });
    // Something has to watch a memo for it to be worked out again.
    createEffect(ids, () => {});
    return { table, ids: () => ids().join(" "), runs: () => runs };
  });
}
const change = (write: () => void) => {
  write();
  flush();
};

describe("sorting", () => {
  test("a column's presses go ascending, descending, unsorted", () => {
    const { table, ids } = setup();
    flush();
    expect(ids()).toBe("a b c d e");
    const name = table.column("name");
    change(() => name.toggleSort());
    expect([ids(), name.sorted]).toEqual(["d e c a b", "asc"]);
    change(() => name.toggleSort());
    expect([ids(), name.sorted]).toEqual(["b a c e d", "desc"]);
    change(() => name.toggleSort());
    expect([ids(), name.sorted]).toEqual(["a b c d e", undefined]);
  });

  test("by one more column", () => {
    const { table, ids } = setup();
    change(() => table.column("team").toggleSort());
    change(() => table.column("age").toggleSort(true));
    expect(ids()).toBe("e c a b d");
    expect([table.column("team").sortPlace, table.column("age").sortPlace]).toEqual([1, 2]);
    change(() => table.column("team").toggleSort(true));
    expect(ids()).toBe("b d e c a");
    change(() => table.column("team").toggleSort());
    expect(table.state.sort).toEqual([]);
  });

  test("options: first direction, an order of one's own, not removable, not sortable", () => {
    const { table, ids } = setup({
      sortRemovable: false,
      columns: [
        { key: "age", sortFirst: "desc" },
        { key: "name", sort: (a: string, b: string) => a.at(-1)!.localeCompare(b.at(-1)!) },
        { key: "team", sort: false },
      ],
    });
    change(() => table.column("age").toggleSort());
    expect(ids()).toBe("d a c e b");
    change(() => table.column("age").toggleSort());
    change(() => table.column("age").toggleSort());
    expect(table.column("age").sorted).toBe("desc");
    change(() => table.column("name").toggleSort());
    expect(ids()).toBe("a e b d c");
    change(() => table.column("team").toggleSort());
    expect(ids()).toBe("a e b d c");
    expect(table.column("team").canSort).toBe(false);
  });
});

describe("filtering", () => {
  test("by columns, all of which have to match", () => {
    const { table, ids } = setup();
    change(() => table.column("team").setFilter(["north"]));
    expect(ids()).toBe("a c e");
    change(() => table.column("age").setFilter({ min: 30 }));
    expect(ids()).toBe("a c");
    expect(table.filteredCount).toBe(2);
    change(() => table.column("team").setFilter(""));
    expect(ids()).toBe("a c d");
    expect(table.state.filters).toEqual({ age: { min: 30 } });
    change(() => table.reset("filters"));
    expect(ids()).toBe("a b c d e");
  });

  test("the search looks for each word in any column that allows it", () => {
    const { table, ids } = setup({ columns: [columns[0], { ...columns[1], search: false }, columns[2]] });
    change(() => table.set("search", "nor E"));
    expect(ids()).toBe("c e");
    change(() => table.set("search", "41"));
    expect(ids()).toBe("");
  });

  test("a column's choices come from the rows every other filter lets through", () => {
    const { table } = setup();
    change(() => {
      table.column("team").setFilter(["north"]);
      table.column("age").setFilter({ min: 40 });
    });
    expect([...table.column("team").counts]).toEqual([
      ["north", 1],
      ["south", 1],
    ]);
    expect(table.column("age").range).toEqual({ min: 29, max: 41 });
  });

  test("a filter and a search of one's own", () => {
    const { table, ids } = setup({
      columns: [{ key: "name", filter: (value, length) => value.length === length }, columns[1]],
      matches: (row, search) => row.age > Number(search),
    });
    change(() => table.column("name").setFilter(3));
    expect(ids()).toBe("e");
    change(() => table.reset());
    change(() => table.set("search", "40"));
    expect(ids()).toBe("a d");
  });
});

describe("pages", () => {
  test("two changes in one handler both apply", () => {
    const { table, ids } = setup({ defaultState: { pageSize: 2 } });
    flush();
    expect([ids(), table.pageCount, table.count]).toEqual(["a b", 3, 5]);
    change(() => {
      table.set("page", (page) => page + 1);
      table.set("page", (page) => page + 1);
    });
    expect([ids(), table.page]).toEqual(["e", 3]);
  });

  test("a search goes back to the first page", () => {
    const { table, ids } = setup({ defaultState: { pageSize: 2, page: 3 } });
    flush();
    expect(ids()).toBe("e");
    change(() => table.set("search", "o"));
    expect(table.page).toBe(1);
  });

  test("rows that go away can't leave the table on a page there isn't", () => {
    const [rows, setRows] = createSignal(people);
    const { table, ids } = setup(() => ({ rows: rows(), defaultState: { pageSize: 2, page: 3 } }));
    flush();
    change(() => setRows(people.slice(0, 3)));
    expect([ids(), table.page]).toEqual(["c", 2]);
  });

  test("a page a server made", () => {
    const { table, ids } = setup({
      rows: people.slice(0, 2),
      manual: true,
      rowCount: 40,
      defaultState: { pageSize: 2, page: 3, sort: [{ id: "name", desc: true }], search: "zzz" },
    });
    flush();
    expect([ids(), table.pageCount, table.count, table.page]).toEqual(["a b", 20, 40, 3]);
    expect(table.rows.map((row) => row.place)).toEqual([5, 6]);
  });

  test("only the page made by a server: how many rows pass is still the server's to say", () => {
    const { table } = setup({ rows: people.slice(0, 2), manual: ["sort", "page"], rowCount: 40 });
    expect([table.filteredCount, table.count]).toEqual([40, 40]);
  });

  test("of top-level rows, each with what is open under it", () => {
    const { ids, table } = setup({ ...tree, pageBy: "root", defaultState: { pageSize: 2, expanded: true } });
    flush();
    expect([ids(), table.pageCount]).toEqual(["src a.ts lib b.ts docs x.md", 2]);
  });
});

describe("selection", () => {
  test("rows, all of them, and all on the page", () => {
    const { table } = setup({ defaultState: { pageSize: 2 } });
    change(() => table.row("b").toggleSelected());
    expect([table.selection, table.pageSelection, table.row("b").selected]).toEqual(["some", "some", true]);
    change(() => table.selectAll(true, "page"));
    expect([table.selection, table.pageSelection]).toEqual(["some", "all"]);
    change(() => table.selectAll(true));
    expect(table.selection).toBe("all");
    change(() => table.selectAll(false));
    expect([table.selection, table.state.selected]).toEqual(["none", []]);
  });

  test("a range, from the row last toggled", () => {
    const { table } = setup({ defaultState: { sort: [{ id: "name", desc: false }] } });
    change(() => table.row("e").toggleSelected());
    change(() => table.row("a").toggleSelected(true, true));
    expect(table.selectedRows.map((row) => row.name)).toEqual(["Bea", "Ines", "Mira"]);
  });

  test("one row at a time, and rows that can't be", () => {
    const { table } = setup({ multiple: false, canSelect: (row) => row.age > 30 });
    change(() => table.row("a").toggleSelected());
    change(() => table.row("d").toggleSelected());
    change(() => table.row("b").toggleSelected());
    expect(table.state.selected).toEqual(["d"]);
    expect(table.row("b").canSelect).toBe(false);
  });

  test("a parent takes its children with it, and isn't selected without them", () => {
    const { table } = setup(tree);
    change(() => table.row("src").toggleSelected());
    expect(table.state.selected).toEqual(["src", "a.ts", "lib", "b.ts"]);
    change(() => table.row("b.ts").toggleSelected());
    expect(table.state.selected).toEqual(["a.ts"]);
    expect([table.row("src").selected, table.row("src").someSelected]).toEqual([false, true]);
  });
});

describe("trees and groups", () => {
  test("a tree opens row by row, sorts beside its siblings, and keeps what leads to a match", () => {
    const { table, ids } = setup(tree);
    flush();
    expect(ids()).toBe("src docs readme");
    change(() => table.row("src").toggleExpanded());
    expect(ids()).toBe("src a.ts lib docs readme");
    expect(table.rows.map((row) => [row.depth, row.canExpand])).toEqual([
      [0, true],
      [1, false],
      [1, true],
      [0, true],
      [0, false],
    ]);
    change(() => table.set("expanded", true));
    change(() => table.column("size").sortBy("desc"));
    expect(ids()).toBe("docs x.md readme src lib b.ts a.ts");
    change(() => table.column("id").setFilter("b.ts"));
    expect(ids()).toBe("src lib b.ts");
  });

  test("closing one row when all are open", () => {
    const { table, ids } = setup({ ...tree, defaultState: { expanded: true } });
    change(() => table.row("src").toggleExpanded());
    expect(ids()).toBe("src docs x.md readme");
  });

  test("what the rows are grouped by here, and whether they can open", () => {
    const { table } = setup({ defaultState: { group: ["team"] } });
    expect([table.groupedBy, table.nested]).toEqual([["team"], false]);
    dispose();
    const served = setup({ ...tree, manual: ["group"], defaultState: { group: ["id"] } }).table;
    expect([served.groupedBy, served.nested]).toEqual([[], true]);
  });

  test("groups, summed up, ordered by their sums", () => {
    const { table, ids } = setup({ defaultState: { group: ["team"] } });
    flush();
    expect(ids()).toBe("team:north team:south");
    const cells = (id: string) => table.columns.map((column) => column.text(table.row(id)));
    expect(table.columns.map((column) => column.id)).toEqual(["team", "name", "age"]);
    expect(cells("team:north")).toEqual(["north", "", "105"]);
    change(() => table.column("age").sortBy("asc"));
    expect(ids()).toBe("team:south team:north");
    change(() => table.row("team:south").toggleExpanded());
    expect(ids()).toBe("team:south b d team:north");
    expect(table.row("b").depth).toBe(1);
    change(() => table.row("team:south").toggleSelected());
    expect(table.state.selected).toEqual(["b", "d"]);
    expect(table.row("team:south").selected).toBe(true);
    change(() => table.column("age").setFilter({ min: 50 }));
    expect(cells("team:south")).toEqual(["south", "", "58"]);
    expect(table.column("age").total).toBe(58);
  });

  test("details under a row without children", () => {
    const { table } = setup({ canExpand: (row) => row.age > 40 });
    change(() => table.row("a").toggleExpanded());
    expect([table.row("a").expanded, table.row("b").canExpand]).toEqual([true, false]);
  });
});

const shown = (table: Table) => table.columns.map((column) => column.id).join(" ");
describe("columns", () => {
  test("hidden, moved, pinned", () => {
    const { table } = setup();
    change(() => table.column("age").move(-1));
    expect(shown(table)).toBe("age name team");
    change(() => table.column("name").toggle());
    expect(shown(table)).toBe("age team");
    change(() => table.column("age").move(1));
    expect(shown(table)).toBe("team age");
    change(() => table.column("name").toggle());
    expect(shown(table)).toBe("team name age");
    change(() => table.column("age").pin("start"));
    change(() => table.column("team").pin("start"));
    expect(shown(table)).toBe("age team name");
    change(() => table.column("team").setWidth(80));
    change(() => table.column("age").setWidth(60.4));
    expect([table.column("team").offset, table.column("team").pinnedEdge]).toEqual([60, true]);
    change(() => table.column("team").move(-1));
    expect([shown(table), table.column("age").offset]).toEqual(["team age name", 80]);
    change(() => table.column("age").pin(undefined));
    expect(shown(table)).toBe("team name age");
  });

  test("what a definition starts with", () => {
    const { table } = setup({
      columns: [
        { key: "name", hidden: true },
        { key: "age", pin: "end", width: 40 },
        { key: "team", width: 90, maxWidth: 100, hide: false },
      ],
    });
    flush();
    expect([shown(table), table.width]).toEqual(["team age", 130]);
    change(() => table.column("team").setWidth(900));
    change(() => table.column("team").toggle(false));
    expect([shown(table), table.width]).toEqual(["team age", 140]);
  });

  test("headings over columns, split where their columns are apart", () => {
    const { table } = setup({
      columns: [columns[0], { header: "Work", columns: [columns[1], columns[2]] }],
    });
    flush();
    const cells = () =>
      table.headers.map((row) => row.cells.map((cell) => `${cell.header} ${cell.colspan}x${cell.rowspan}`));
    expect(cells()).toEqual([
      ["Name 1x2", "Work 2x1"],
      ["Age 1x1", "Team 1x1"],
    ]);
    const before = table.headers[1].cells[0];
    change(() => table.column("team").pin("start"));
    expect(cells()).toEqual([
      ["Work 1x1", "Name 1x2", "Work 1x1"],
      ["Team 1x1", "Age 1x1"],
    ]);
    expect(table.headers[1].cells[1]).toBe(before);
  });
});

describe("what is worked out again", () => {
  test("a new array of the same rows changes nothing, and a row keeps its object", () => {
    const [rows, setRows] = createSignal(people);
    const { table, ids, runs } = setup(() => ({ rows: rows() }));
    flush();
    const [before, row] = [runs(), table.rows[2]];
    change(() => setRows([...people]));
    expect(runs()).toBe(before);
    change(() =>
      setRows(
        people.toReversed().map(({ id, name, age, team }) => ({ id, name: name.toUpperCase(), age, team })),
      ),
    );
    expect(ids()).toBe("e d c b a");
    expect(table.rows[2]).toBe(row);
    expect(row.data.name).toBe("INES");
  });

  test("each step only when what it reads has changed", () => {
    const reads = { name: 0, age: 0, compare: 0 };
    const { table } = setup({
      columns: [
        { id: "name", value: (row) => (reads.name++, row.name) },
        {
          id: "age",
          value: (row) => (reads.age++, row.age),
          sort: (a: number, b: number) => (reads.compare++, a - b),
        },
      ],
    });
    flush();
    expect(reads).toEqual({ name: 0, age: 0, compare: 0 });
    change(() => table.column("age").toggleSort());
    const { compare } = reads;
    expect(reads.age).toBe(5);
    // Another direction and a filter compare nothing again.
    change(() => table.column("age").toggleSort());
    change(() => table.column("name").setFilter("o"));
    expect(reads).toEqual({ name: 5, age: 5, compare });
  });

  test("a row held in a store: a write to one field reaches what reads it, and the sort when it is by it", () => {
    const [rows, setRows] = createStore(structuredClone(people));
    const { table, ids, runs } = setup({ rows });
    flush();
    const names: string[] = [];
    createRoot(() =>
      createEffect(
        () => table.rows[1].data.name as string,
        (name) => void names.push(name),
      ),
    );
    flush();
    const before = runs();
    change(() => setRows((draft) => void (draft[1].name = "Zoe")));
    expect(names).toEqual(["Otto", "Zoe"]);
    expect(runs()).toBe(before);
    change(() => table.column("name").sortBy("desc"));
    expect(ids()).toBe("b a c e d");
    change(() => setRows((draft) => void (draft[1].name = "Abe")));
    expect(ids()).toBe("a c e d b");
    change(() => setRows((draft) => void draft.push({ id: "f", name: "Yan", age: 1, team: "north" })));
    expect(ids()).toBe("f a c e d b");
  });
});

describe("state the app holds", () => {
  test("the handler gets the value, and the table shows what it is given", async () => {
    const [sort, setSort] = createSignal([{ id: "age", desc: false }]);
    const seen: unknown[] = [];
    const { table, ids } = setup(() => ({
      state: { sort: sort() },
      onSortChange: (next: TableState["sort"]) => {
        seen.push(next);
        setSort(next);
      },
    }));
    flush();
    expect(ids()).toBe("b e c a d");
    table.column("age").toggleSort();
    await settle();
    expect(seen).toEqual([[{ id: "age", desc: true }]]);
    expect(ids()).toBe("d a c e b");
    // The app decides: a state it doesn't take doesn't show.
    change(() => setSort([]));
    expect(ids()).toBe("a b c d e");
  });

  test("a handler alone only listens, and hears the last of a handler's changes", async () => {
    const pages: number[] = [];
    const states: TableState[] = [];
    const { table, ids } = setup({
      defaultState: { pageSize: 2 },
      onPageChange: (page: number) => void pages.push(page),
      onStateChange: (state) => void states.push(state),
    });
    table.set("page", (page) => page + 1);
    table.set("page", (page) => page + 1);
    await settle();
    expect(pages).toEqual([3]);
    expect(ids()).toBe("e");
    expect(states).toEqual([{ ...table.state, page: 3 }]);
  });
});

test("groups are sorted by what their rows say of the column", () => {
  const { table } = setup({ defaultState: { group: ["team"], sort: [{ id: "age", desc: true }] } });
  // North adds up to 105 and south to 81, though the oldest is in the south.
  expect(table.rows.map((row) => [row.group?.value, table.column("age").value(row)])).toEqual([
    ["north", 105],
    ["south", 81],
  ]);
  change(() => table.column("age").sortBy("asc"));
  expect(table.rows.map((row) => row.group?.value)).toEqual(["south", "north"]);
});

test("a new sort, search or filter starts at the first page", () => {
  const { table } = setup({ defaultState: { pageSize: 1 } });
  for (const write of [
    () => table.column("name").toggleSort(),
    () => table.set("search", "a"),
    () => table.column("team").setFilter("north"),
  ]) {
    change(() => table.set("page", 2));
    expect(table.page).toBe(2);
    change(write);
    expect(table.page).toBe(1);
  }
});

test("an action that is still waiting makes the table work nothing out again", async () => {
  const value = vi.fn<(row: Person) => string>((row) => row.name);
  const [other, setOther] = createSignal(1);
  const { table, ids } = setup(() => ({
    columns: [{ id: "name", value, sort: true }],
    canExpand: () => other() > 0,
    defaultState: { sort: [{ id: "name", desc: false }] },
  }));
  flush();
  value.mockClear();
  const { promise, resolve } = Promise.withResolvers<void>();
  const done = action(function* () {
    setOther(2);
    table.row("c").toggleExpanded();
    yield promise;
  })();
  await settle();
  // The table answers while the app waits.
  expect(table.row("c").expanded).toBe(true);
  expect(ids()).toBe("d e c a b");
  resolve();
  await done;
  await settle();
  expect(value).not.toHaveBeenCalled();
});

test("the pages hold every row once, whatever is sorted, filtered, grouped and open", async () => {
  const rows = Array.from({ length: 30 }, (_, at) => ({
    id: `${at}`,
    name: `${(at * 7) % 11}`,
    age: at % 5 ? at % 4 : null,
    team: `${at % 3}`,
    sub: at % 6 ? [] : [{ id: `${at}/x`, name: "x", age: 1, team: "0" }],
  }));
  const names = fc.constantFrom("name", "age", "team");
  const { table } = setup({ rows, subRows: (row) => row.sub });
  const rowIds = () => table.rows.map(({ id }) => id);
  await fc.assert(
    fc.property(
      fc.record({
        sort: fc.uniqueArray(fc.record({ id: names, desc: fc.boolean() }), { selector: ({ id }) => id }),
        group: fc.uniqueArray(names, { maxLength: 2 }),
        filters: fc.record({ team: fc.constantFrom("", "1") }),
        expanded: fc.oneof(fc.constant(true as const), fc.subarray(["0", "6", "team:1", "team:0"])),
      }),
      fc.integer({ min: 1, max: 12 }),
      (state, pageSize) => {
        change(() => {
          for (const [key, part] of Object.entries(state))
            table.set(key as "sort", part as TableState["sort"]);
          table.set("pageSize", undefined);
        });
        const all = rowIds();
        change(() => table.set("pageSize", pageSize));
        const paged: string[][] = [];
        for (let page = 1; page <= table.pageCount; page++) {
          change(() => table.set("page", page));
          paged.push(rowIds());
        }
        expect(paged.flat()).toEqual(all);
        expect(paged.slice(0, -1).every((page) => page.length === pageSize)).toBe(true);
        expect(new Set(all).size).toBe(all.length);
      },
    ),
    { numRuns: 60 },
  );
});

test("joined cells cover every row once, and only rows with the same value", async () => {
  const teams = fc.array(fc.constantFrom("north", "south", ""), { minLength: 1, maxLength: 12 });
  await fc.assert(
    fc.property(teams, fc.integer({ min: 1, max: 5 }), (list, pageSize) => {
      dispose();
      const { table } = setup({
        rows: list.map((team, at) => ({ id: at, team })),
        columns: [{ key: "team", span: true }, { key: "id" }],
        defaultState: { pageSize },
      });
      // The slow way: a cell starts where the value changes, and an empty value joins nothing.
      const page = list.slice(0, pageSize);
      const starts = page.map((team, at) => team === "" || team !== page[at - 1]);
      const spans = starts.map((start, at) => {
        const next = starts.indexOf(true, at + 1);
        return start ? (next < 0 ? page.length : next) - at : 0;
      });
      expect(table.rows.map((row) => table.column("team").span(row))).toEqual(spans);
      expect(table.rows.map((row) => table.column("id").span(row))).toEqual(page.map(() => 1));
    }),
    { numRuns: 60 },
  );
});

test("a joined cell doesn't reach over rows that aren't rendered", () => {
  const { table } = setup({
    rows: [1, 2, 3, 4, 5].map((id) => ({ id, team: "Red" })),
    columns: [{ key: "team", span: true }],
  });
  const rendered = [0, 1, 4].map((at) => table.rows[at]);
  let release: (() => void) | undefined;
  change(() => (release = table.internals.setWindow(() => rendered)));
  expect(rendered.map((row) => table.column("team").span(row))).toEqual([2, 0, 1]);
  expect(table.rowCount).toBe(6);
  // Without the window the whole page is rendered again.
  change(() => release?.());
  expect(table.rows.map((row) => table.column("team").span(row))).toEqual([5, 0, 0, 0, 0]);
  expect(table.rowCount).toBe(undefined);
});

test("a joined cell ends at an open row, which has its details under it", () => {
  const { table } = setup({
    rows: [1, 2, 3, 4].map((id) => ({ id, team: "Red" })),
    columns: [{ key: "team", span: true }],
    canExpand: () => true,
  });
  change(() => table.rows[1].toggleExpanded());
  expect(table.rows.map((row) => table.column("team").span(row))).toEqual([2, 0, 2, 0]);
});

test("an app that holds the whole state gets a handler's changes at once", async () => {
  const [state, setState] = createSignal<Partial<TableState>>({ sort: [], page: 2, pageSize: 2 });
  const onStateChange = vi.fn<(next: TableState) => void>((next) => void setState(next));
  const { table, ids } = setup(() => ({ state: state(), onStateChange }));
  flush();
  expect(ids()).toBe("c d");
  change(() => table.column("name").toggleSort());
  await settle();
  expect(onStateChange).toHaveBeenCalledTimes(1);
  expect([table.page, ids()]).toEqual([1, "d e"]);
});

test("a reset of everything goes back to the page the table started on", () => {
  const { table } = setup({ defaultState: { page: 2, pageSize: 2 } });
  change(() => table.set("pageSize", 1));
  change(() => table.reset());
  expect([table.page, table.state.pageSize]).toEqual([2, 2]);
});

test("a column's text isn't asked for an empty value", () => {
  const { table, ids } = setup({
    rows: [{ id: "a", age: 1 }, { id: "b", age: null }, { id: "c" }],
    columns: [{ key: "age", text: (value) => value.toFixed(1) }],
  });
  change(() => table.set("search", "1.0"));
  expect(ids()).toBe("a");
  expect(table.column("age").text(table.row("b"))).toBe("");
});

test("a function given in place of another is used, and one written inline again isn't", () => {
  const [exact, setExact] = createSignal(false);
  const [page, setPage] = createSignal(1);
  const subRows = vi.fn<(row: { sub?: unknown[] }) => unknown[] | undefined>((row) => row.sub);
  const { table, ids } = setup(() => ({
    ...tree,
    state: { page: page() },
    subRows: (row) => subRows(row),
    matches: exact() ? (row, search) => row.id === search : (row, search) => row.id.startsWith(search),
  }));
  change(() => table.set("search", "read"));
  expect(ids()).toBe("readme");
  const calls = subRows.mock.calls.length;
  change(() => setPage(2));
  expect(subRows).toHaveBeenCalledTimes(calls);
  change(() => setExact(true));
  expect(ids()).toBe("");
});

describe("columns that come and go", () => {
  test("a hidden one keeps its pin when the ones beside it move", () => {
    const { table } = setup({
      defaultState: { pinned: { start: ["name", "age", "team"] }, hidden: ["age"] },
    });
    change(() => table.column("name").move(1));
    expect(table.state.pinned.start).toEqual(["team", "age", "name"]);
  });

  test("one that comes later starts hidden or pinned, as its definition says", () => {
    const [list, setList] = createSignal(columns);
    const { table } = setup(() => ({ columns: list() }));
    flush();
    change(() => setList([...columns, { key: "x", hidden: true }, { key: "y", pin: "start" }]));
    expect(shown(table)).toBe("y name age team");
    // Once: what the user does with it stays.
    change(() => table.column("x").toggle(true));
    change(() => setList(columns));
    change(() => setList([...columns, { key: "x", hidden: true }]));
    expect(shown(table)).toBe("name age team x");
  });

  test("once, when a layout was put back before the columns came", () => {
    const [list, setList] = createSignal<ColumnDef[]>([]);
    const { table } = setup(() => ({ columns: list() }));
    flush();
    change(() => table.set("pinned", { start: ["team"] }));
    change(() => setList([...columns.slice(0, 2), { key: "team", pin: "end" }]));
    expect([shown(table), table.state.pinned]).toEqual(["team name age", { start: ["team"] }]);
  });

  test("not when the state that was saved has a say", () => {
    const [list, setList] = createSignal(columns);
    const { table } = setup(() => ({ columns: list(), defaultState: { hidden: [] } }));
    flush();
    change(() => setList([...columns, { key: "x", hidden: true }]));
    expect(shown(table)).toBe("name age team x");
  });
});

describe("one row at a time", () => {
  test("only a row that can be selected, not what is above or groups it, nor all of them", () => {
    const { table } = setup({
      ...tree,
      multiple: false,
      canSelect: (row) => !row.sub,
      defaultState: { expanded: true },
    });
    change(() => table.row("docs").toggleSelected());
    change(() => table.selectAll(true));
    expect([table.state.selected, table.row("docs").canSelect]).toEqual([[], false]);
    change(() => table.row("x.md").toggleSelected());
    expect(table.state.selected).toEqual(["x.md"]);
    dispose();
    const grouped = setup({ multiple: false, defaultState: { group: ["team"] } }).table;
    change(() => grouped.rows[0].toggleSelected());
    expect(grouped.state.selected).toEqual([]);
  });
});

test("a parent that can't be selected itself is as selected as what is under it", () => {
  const { table } = setup({ ...tree, canSelect: (row) => !row.sub });
  const docs = table.row("docs");
  change(() => docs.toggleSelected());
  expect([docs.selected, docs.someSelected, table.state.selected]).toEqual([true, false, ["x.md"]]);
  change(() => docs.toggleSelected());
  expect([docs.selected, table.state.selected]).toEqual([false, []]);
});

test("a pinned row isn't in its group or under its parent too", () => {
  const groups = setup({
    defaultState: { group: ["team"], expanded: true, pinnedRows: { top: ["a"] } },
  });
  flush();
  expect([groups.table.topRows.map(({ id }) => id), groups.ids()]).toEqual([
    ["a"],
    "team:north c e team:south b d",
  ]);
  // The group still counts it.
  expect(groups.table.column("age").text(groups.table.rows[0])).toBe("105");
  dispose();
  const branches = setup({ ...tree, defaultState: { expanded: true, pinnedRows: { bottom: ["lib"] } } });
  flush();
  expect(branches.ids()).toBe("src a.ts docs x.md readme");
});

test("a tree's total is that of its top level, as a group's is", () => {
  const { table } = setup({ ...tree, columns: [{ key: "id" }, { key: "size", aggregate: "sum" }] });
  expect(table.column("size").total).toBe(15);
});

test("a heading says which columns are at its sides", () => {
  const { table } = setup({ columns: [{ header: "Person", columns: columns.slice(0, 2) }, columns[2]] });
  const [person, team] = table.headers[0].cells;
  expect([person.first.id, person.last.id, team.first.id, team.last.id]).toEqual([
    "name",
    "age",
    "team",
    "team",
  ]);
});
