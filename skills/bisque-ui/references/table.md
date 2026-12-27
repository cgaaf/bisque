# Table

Sorting, filtering, selection, pages, groups, column layout and a hundred thousand rows, on a native table element.

Source after `bisque copy`: `<copy>/table/table.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { createTable } from "./bisque/functions.js"
import { TableColumnDef, tableCell, TableHeader, TableSortTrigger, TableRow } from "./bisque/table/table.rx"

columns: TableColumnDef[] = [
  { key: "name", header: "Name" },
  { key: "joined", header: "Joined", text: date => date.toLocaleString() },
]
table = createTable({ rows: people, columns: columns })

<table>
  <thead>
    {for line in table.headers {
      <tr>
        {for cell in line.cells {
          <TableHeader cell={cell}>
            <TableSortTrigger column={table.column(cell.key)}>{cell.header}</TableSortTrigger>
          </TableHeader>
        }}
      </tr>
    }}
  </thead>
  <tbody>
    {for row in table.rows {
      <TableRow row={row}>
        {for column in table.columns {
          <td {...tableCell(column)}>{column.text(row)}</td>
        }}
      </TableRow>
    }}
  </tbody>
</table>
```

## TableRoot

Renders `<table>`. The `<table>`, with the number of rows for assistive technology while only those in view are rendered. A table that renders all its rows can be a plain `<table>`.

Props type: `TableRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table, from `createTable`. |

## TableColumnGroup

Renders `<colgroup>`. A `<colgroup>` that gives the columns their widths, which is all it takes with `table-layout: fixed`. A column without a width shares what the others leave.

Props type: `TableColumnGroupProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |

| Data attribute | Meaning |
| --- | --- |
| `data-column` | On each `<col>`: the column's id. |

## TableHeader

Renders no element of its own. A header cell, a `<th>`: a column's own, with `aria-sort` while it is sorted, or a heading over several columns.

Props type: `TableHeaderProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `cell` (required) | `TableHeaderCell` |  | The cell: one of `line.cells`, for a line of `table.headers`. |

| Data attribute | Meaning |
| --- | --- |
| `data-align` | The column's `align`: `start`, `center` or `end`. |
| `data-column` | The column's id. |
| `data-edge` | Present on the pinned column that the others scroll under. |
| `data-pinned` | `start` or `end` while the column is pinned. |
| `data-resizing` | Present while the column is being resized. |
| `data-sorted` | `asc` or `desc` while the column is sorted. |

| CSS variable | Meaning |
| --- | --- |
| `--column-offset` | On a pinned column: its distance from the edge it is pinned to. |

## TableSortTrigger

Renders `<button>`. A button that sorts by its column: ascending, descending, then not at all. With Shift held it adds the column to the sort. Disabled for a column that can't be sorted. Put it in the column's TableHeader.

Props type: `TableSortTriggerProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to sort by. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the column can't be sorted. |
| `data-sort-place` | Its place among the sorted columns, from 1, while there are several. |
| `data-sorted` | `asc` or `desc` while the column is sorted. |

## TableColumnResizer

Renders `<span>`. A handle that resizes its column by dragging; Escape puts the width back. It is a focusable `separator` whose value is the width: the arrow keys resize by 10 pixels (50 with Shift), Home and End go to the smallest and largest width, and Enter or a double click fits the column to its cells. Give it an `aria-label` that names the column.

Props type: `TableColumnResizerProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to resize. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the column can't be resized. |
| `data-resizing` | Present while the column is being resized. |

## TableBody

Renders `<tbody>`. A `<tbody>` that renders the rows in view and keeps the height of the others. Put the rows of `window.rows` in it. A table that renders all its rows can have a plain `<tbody>`.

Props type: `TableBodyProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `window` (required) | `TableWindowInstance` |  | What `createTableWindow` returns. |

## TableRow

Renders `<tr>`. A body row, a `<tr>`, with its state as `data-*` attributes to style by.

Props type: `TableRowComponentProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TableRowInstance` |  | The row: one of `table.rows`, or of a window's. |

| Data attribute | Meaning |
| --- | --- |
| `data-depth` | How deep the row is under groups and parents; absent at the top. |
| `data-expanded` | Present while the row is open. |
| `data-group` | Present on a group's row. |
| `data-pinned` | `top` or `bottom` while the row is pinned. |
| `data-row` | The row's id. |
| `data-selected` | Present while the row is selected. |

## TableSelectRow

Renders `<input>`. A native checkbox that selects its row and what is under it. Shift with a press selects every row from the last one pressed to this one. Mixed while only some of what is under it is selected, disabled for a row that can't be selected. Labelled "Select row": pass an `aria-label` that names the row.

Props type: `TableSelectRowProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TableRowInstance` |  | The row to select. |

## TableSelectAll

Renders `<input>`. A native checkbox that selects every row that passes the filters, or every row on the page: checked when all are selected, mixed when some are. Labelled "Select all rows".

Props type: `TableSelectAllProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |
| `scope` | `"all" \| "page"` | `"all"` | Which rows the box stands for: `all`, or those on the `page`. |

## TableExpandTrigger

Renders `<button>`. A button that shows and hides what is under its row: children, a group's rows, or details the app renders while `row.expanded`. It carries `aria-expanded`, and is disabled for a row with nothing under it.

Props type: `TableExpandTriggerProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TableRowInstance` |  | The row to open. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the row has nothing to show. |
| `data-expanded` | Present while the row is open. |

## TableColumnFilter

Renders `<input>`. A text input that filters by its column. Empty means no filter. Disabled for a column that can't be filtered.

Props type: `TableColumnFilterProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to filter by. |

| Data attribute | Meaning |
| --- | --- |
| `data-filtered` | Present while the column has a filter. |

## TableSearch

Renders `<input>`. A search input over every column that allows it: rows are kept that have each of its words in some column.

Props type: `TableSearchProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |

| Data attribute | Meaning |
| --- | --- |
| `data-filtered` | Present while there is a search. |

## TableColumnToggle

Renders `<input>`. A native checkbox that shows and hides its column. Disabled for a column that can't be hidden. Label it with the column's name.

Props type: `TableColumnToggleProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to show and hide. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-pressed` | Present when pressed. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `tableCell(column: TableColumnInstance)`: A cell's attributes, for a `<td>`, or a `<th scope="row">` in the column that names the row. For styling: `data-align`, and for a pinned column `data-pinned` with the distance from that edge in `--column-offset` (`position: sticky; inset-inline-start: var(--column-offset)`). `data-edge` is on the last pinned column, the one the others scroll under.
- `tableGrid(cells: TableCellsInstance)`: The table's attributes when its cells can be selected (`createTableCells`): spread them on the `<table>`, and `tableGridCell` on each cell. The cells are one stop for the Tab key; from there the arrow keys, Home, End, Page Up and Page Down move between the cells, with Shift they select, and Ctrl (Command) goes to the end. A drag selects too, Ctrl+A selects everything and Ctrl+C copies the selection as a spreadsheet pastes it.
- `tableGridCell(cells: TableCellsInstance, row: TableRowInstance, column: TableColumnInstance)`: A selectable cell's attributes, beside those of `tableCell`. For styling: `data-selected`, and `data-active` on the cell the arrow keys start from.
- `tableSortTrigger(o: TableSortTriggerOptions)`: A button that sorts by its column: ascending, descending, then not at all. With Shift held it adds the column to those already sorted by. Disabled for a column that can't be sorted. Put it inside the column's TableHeader, whose `aria-sort` tells assistive technology the result.
- `tableColumnResizer(o: TableColumnResizerOptions)`: A handle that resizes its column. Drag it (Escape puts the width back), or focus it and press the arrow keys, with Shift for bigger steps, or Home and End for the smallest and largest width. A double click or Enter fits the column to what its cells hold. It is a focusable `separator` whose value is the width in pixels.
- `tableRow(row: TableRowInstance)`: A body row's attributes, for a `<tr>` of your own: what `TableRow` renders, without a component for each row.
- `tableExpandTrigger(o: TableExpandTriggerOptions)`: A button that shows and hides what is under its row: its children in a tree, a group's rows, or details the app renders while `row.expanded`. Disabled for a row with nothing under it.

```ts
type TableSortTriggerOptions = {
  column: TableColumnInstance
}
type TableColumnResizerOptions = {
  column: TableColumnInstance
}
type TableExpandTriggerOptions = {
  row: TableRowInstance
}
```

## Functions

From `<copy>/functions.js`:

```ts
// A table's state and its rows: sorting, filters, groups, selection, pages.
createTable(options: TableOptions): Table

// Only the rows in view, for `<TableBody window={window}>`.
createTableWindow(table: Table, options: TableWindowOptions): TableWindow

// Keyboard focus and copying by cell.
createTableCells(table: Table, options: TableCellsOptions): TableCells

/** Written inline, each option may be a new function whenever the options are read; what it reads stays live. */
type TableOptions = {
  rows: readonly any[] | undefined;
  columns: readonly ColumnDef[];
  /** A row's id: selection, expansion and the row's element follow it. Default: `row.id`, or its position. */
  rowId?: (row: any, position: number) => string | number;
  /** A row's children, for a tree. */
  subRows?: (row: any) => readonly any[] | undefined;
  /** State the app holds, with its `on…Change`. What is left out, the table holds. */
  state?: Partial<TableState>;
  defaultState?: Partial<TableState>;
  /** Whether a row can be selected. Default: every row. */
  canSelect?: (row: any) => boolean;
  /** Whether more than one row can be selected. Default: true. */
  multiple?: boolean;
  /** Whether a row without children opens, to show details the app renders. Default: false. */
  canExpand?: (row: any) => boolean;
  /** Whether a press with Shift sorts by one more column. Default: true. */
  multiSort?: boolean;
  /** Whether a third press takes the sort away. Default: true. */
  sortRemovable?: boolean;
  /** Finds rows for the search instead of the table's own words-in-any-column. */
  matches?: (row: any, search: string) => boolean;
  /** Steps done elsewhere, usually on a server: `rows` is shown as it comes. `true`: all four. */
  manual?: boolean | Stage[];
  /** How many rows there are in all, when `rows` is one page of them. */
  rowCount?: number;
  /** What a page is a number of: the rows shown, or the top-level rows, each with all that is open under it. */
  pageBy?: "row" | "root";
  /** Where a column goes while the rows are grouped by it. Default: "first". */
  groupedColumns?: "first" | "stay" | "hide";
  onStateChange?: (state: TableState) => void;
}

type ColumnDef = {
  /** Names the column. Default: `key`. */
  id?: string;
  /** The property of a row that the column shows. */
  key?: string;
  /** The column's value for a row, instead of `key`: what is sorted, filtered, grouped and summed up. */
  value?: (row: any) => unknown;
  /** The value as text: what a cell shows and the search looks in. Not asked for an empty value, which has none.
   * `row` is undefined for a group's total. */
  text?: (value: any, row: any) => string;
  /** Yours: the table only hands these back. */
  header?: any;
  footer?: any;
  meta?: any;
  /** Columns under this one: it is then a heading over them, and nothing else here applies. */
  columns?: readonly ColumnDef[];
  /** Orders two values, or `false`: the column can't be sorted. Default: text as people sort it, or by size. */
  sort?: boolean | ((a: any, b: any) => number);
  /** The direction of the first press. Default: "asc". */
  sortFirst?: "asc" | "desc";
  /** Whether a value passes the column's filter, or `false`: the column can't be filtered. Default: by the kind
   * of filter value: text is searched for, a list matches any of its values, `{ min, max }` is a range. */
  filter?: boolean | ((value: any, query: any, row: any) => boolean);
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
    | ((values: any[]) => unknown);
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

/** Everything the user can change. It is plain data: save `table.state`, and give it back as `defaultState`. */
type TableState = {
  /** The columns sorted by, the most important first. */
  sort: Sort[];
  /** Filter values by column id. */
  filters: Record<string, any>;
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

type Sort = { id: string; desc: boolean };

type Stage = "sort" | "filter" | "group" | "page";

type Table = {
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
  readonly selectedRows: any[];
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
};

type Row = {
  readonly id: string;
  readonly table: Table;
  /** The row's number in the data (./table-data.ts), a group's past the end of it, or -1 once it is gone. */
  readonly number: number;
  /** Your row, as it is in the data: undefined for a group's row. */
  readonly data: any;
  /** For the row of a group: what it groups. */
  readonly group: Group | undefined;
  /** How deep the row is under groups and parents, from 0. */
  readonly depth: number;
  /** Its place among all the rows of the body, from 1. */
  readonly place: number;
  /** For `aria-rowindex`, the header's rows counted too: set while only the rows in view are rendered. */
  readonly rowIndex: number | undefined;
  /** A group is selected when all of its rows are, and so is a parent that can't be selected itself. */
  readonly selected: boolean;
  /** Not selected itself, but some of what is under it is. */
  readonly someSelected: boolean;
  readonly canSelect: boolean;
  /** Selects the row and what is under it, or, with `extend`, every row from the last one toggled to this one. */
  toggleSelected(on?: boolean, extend?: boolean): void;
  readonly hasSubRows: boolean;
  readonly canExpand: boolean;
  readonly expanded: boolean;
  toggleExpanded(on?: boolean): void;
  readonly pinned: "top" | "bottom" | undefined;
  pin(side: "top" | "bottom" | undefined): void;
};

/** Rows that share a value. Its number is one past the data's, in the order of `Arranged.groups`. */
type Group = {
  id: string;
  /** The column grouped by. */
  column: string;
  value: unknown;
  depth: number;
  /** The rows in it, at the top level of the data, in order. */
  rows: Uint32Array;
  groups: Group[];
};

type Column = {
  readonly id: string;
  readonly table: Table;
  /** The definition the column was made from. */
  readonly def: ColumnDef;
  readonly header: any;
  /** The column's value for a row; for a group's row, the group's value or the column summed up over it. */
  value(row: Row): any;
  /** The value as text. */
  text(row: Row): string;
  /** For a column with `span`: how many rows the cell covers, or 0 where the cell above covers it. */
  span(row: Row): number;
  readonly canSort: boolean;
  readonly sorted: "asc" | "desc" | undefined;
  /** Its place among the columns sorted by, from 1; undefined when it is the only one or not sorted. */
  readonly sortPlace: number | undefined;
  /** Sorts by this column alone, or, with `add`, by it after those already sorted by. */
  sortBy(direction: "asc" | "desc" | undefined, add?: boolean): void;
  /** What a press on the header does: one direction, the other, then none. */
  toggleSort(add?: boolean): void;
  readonly canFilter: boolean;
  /** The column's filter value; undefined when it isn't filtered. */
  readonly filter: any;
  setFilter(value: unknown): void;
  /** Its values and how often each occurs, most frequent first, in the rows that every other filter lets through:
   * the choices for a filter. */
  readonly counts: Map<any, number>;
  /** Its smallest and largest value in those same rows. */
  readonly range: { min: any; max: any } | undefined;
  /** The column summed up (`aggregate`) over every row that passes the filters, at the top level of a tree: for a
   * footer. */
  readonly total: any;
  readonly canHide: boolean;
  readonly visible: boolean;
  toggle(on?: boolean): void;
  /** Moves the column by a number of places, among the columns pinned as it is. */
  move(by: number): void;
  readonly pinned: Side | undefined;
  pin(side: Side | undefined): void;
  /** For a pinned column: how far from its edge it stays, in pixels. */
  readonly offset: number | undefined;
  /** Whether it is the pinned column that the others scroll under: the one to draw a shadow on. */
  readonly pinnedEdge: boolean;
  readonly canResize: boolean;
  readonly resizing: boolean;
  /** In pixels; undefined for a column that shares what the others leave. */
  readonly width: number | undefined;
  readonly minWidth: number;
  readonly maxWidth: number;
  /** `undefined` puts the width back to the definition's. */
  setWidth(width: number | undefined): void;
  clampWidth(width: number): number;
  readonly grouped: boolean;
  toggleGroup(on?: boolean): void;
};

type Side = "start" | "end";

type HeaderRow = { key: string; cells: HeaderCell[] };

/** A cell of the header: a column's own, or a heading over several. */
type HeaderCell = {
  key: string;
  /** Undefined for a heading over several columns. */
  column: Column | undefined;
  /** The columns at its two sides: the same one, but for a heading. */
  first: Column;
  last: Column;
  header: any;
  colspan: number;
  rowspan: number;
};

type Selected = "all" | "some" | "none";

type TableWindowOptions = {
  /** The height of a row, in pixels. A row that turns out to have another (it wraps, or shows its details) is
   * measured, and the scrollbar follows. */
  rowHeight: number;
  /** Rows rendered beyond each edge of the view. Default: 6. */
  overscan?: number;
};

type TableWindow = {
  /** The rows to render: those in view and a few around them. */
  readonly rows: Row[];
  /** The height of the rows left out before and after them, in pixels. */
  readonly before: number;
  readonly after: number;
  /** For the `<tbody>`. */
  ref: (body: HTMLElement) => void;
  /** Scrolls just far enough to show a row whole. */
  scrollTo: (id: string) => void;
};

type TableCellsOptions = {
  /** The table's window, when it has one, so that the arrow keys reach rows that aren't rendered. */
  window?: TableWindow;
  /** Whether a column's cells can be selected. Default: every column. */
  canSelect?: (column: Column) => boolean;
};

type TableCells = {
  /** The cell the arrow keys start from. */
  readonly active: TableCell | undefined;
  /** How many cells are selected on the page. */
  readonly count: number;
  isSelected: (row: Row, column: Column) => boolean;
  isActive: (row: Row, column: Column) => boolean;
  /** Selects the cells between two corners, or one cell. `add` keeps what is selected already. */
  select: (from: TableCell, to?: TableCell, add?: boolean) => void;
  clear: () => void;
  /** The selected cells as a spreadsheet pastes them: tabs between columns, a line for each row. */
  readonly text: string;
  /** Whether the Tab key stops at a cell: at the active one, or the first while that isn't in the document. */
  isStop: (row: Row, column: Column) => boolean;
  /** For the `<table>`. */
  handlers: {
    onFocusIn: (event: FocusEvent) => void;
    onMouseDown: (event: MouseEvent) => void;
    onKeyDown: (event: KeyboardEvent) => void;
    onCopy: (event: ClipboardEvent) => void;
  };
};

type TableCell = { row: string; column: string };
```
