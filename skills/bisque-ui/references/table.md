# Table

Sorting, filtering, selection, pages, groups, column layout and a hundred thousand rows, on a native table element.

Source after `bisque copy`: `<copy>/table/table.rx`. Parts are named exports of that file.

## Anatomy

```rx
import { createTable } from "./bisque/internal/table.js"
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

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table, from `createTable`. |

## TableColumnGroup

Renders `<colgroup>`. A `<colgroup>` that gives the columns their widths, which is all it takes with `table-layout: fixed`. A column without a width shares what the others leave.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |

| Data attribute | Meaning |
| --- | --- |
| `data-column` | On each `<col>`: the column's id. |

## TableHeader

Renders no element of its own. A header cell, a `<th>`: a column's own, with `aria-sort` while it is sorted, or a heading over several columns.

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

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to resize. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the column can't be resized. |
| `data-resizing` | Present while the column is being resized. |

## TableBody

Renders `<tbody>`. A `<tbody>` that renders the rows in view and keeps the height of the others. Put the rows of `window.rows` in it. A table that renders all its rows can have a plain `<tbody>`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `window` (required) | `TableWindowInstance` |  | What `createTableWindow` returns. |

## TableRow

Renders no element of its own. A body row, a `<tr>`, with its state as `data-*` attributes to style by.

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

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TableRowInstance` |  | The row to select. |

## TableSelectAll

Renders `<input>`. A native checkbox that selects every row that passes the filters, or every row on the page: checked when all are selected, mixed when some are. Labelled "Select all rows".

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |
| `scope` | `"all" \| "page"` | `"all"` | Which rows the box stands for: `all`, or those on the `page`. |

## TableExpandTrigger

Renders `<button>`. A button that shows and hides what is under its row: children, a group's rows, or details the app renders while `row.expanded`. It carries `aria-expanded`, and is disabled for a row with nothing under it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TableRowInstance` |  | The row to open. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the row has nothing to show. |
| `data-expanded` | Present while the row is open. |

## TableColumnFilter

Renders `<input>`. A text input that filters by its column. Empty means no filter. Disabled for a column that can't be filtered.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to filter by. |

| Data attribute | Meaning |
| --- | --- |
| `data-filtered` | Present while the column has a filter. |

## TableSearch

Renders `<input>`. A search input over every column that allows it: rows are kept that have each of its words in some column.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `table` (required) | `TableInstance` |  | The table. |

| Data attribute | Meaning |
| --- | --- |
| `data-filtered` | Present while there is a search. |

## TableColumnToggle

Renders `<input>`. A native checkbox that shows and hides its column. Disabled for a column that can't be hidden. Label it with the column's name.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `column` (required) | `TableColumnInstance` |  | The column to show and hide. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-pressed` | Present when pressed. |
