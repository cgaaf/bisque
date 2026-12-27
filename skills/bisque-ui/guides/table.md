# Table

`createTable` from `bisque/functions.js` holds a table's state and works out its rows; the app writes native
`<table>` elements and loops over them, and each part takes the table, column or row it is about as a prop. There
is no Root to nest in and no part for a cell. A table with nothing to sort, filter or select needs none of this:
write the elements. [table.md](../references/table.md) has the parts, every option, and what a table, a row and a column hold.

```rx
columns: TableColumnDef[] = [{ key: "name", header: "Name" }, { key: "total", header: "Total", align: "end", text: n => n.toFixed(2) }]
table = createTable({ rows: orders, columns: columns, defaultState: { pageSize: 20 } })

<tbody>
  {for row in table.rows {
    <TableRow row={row}>
      {for column in table.columns {
        <td {...tableCell(column)}>{column.text(row)}</td>
      }}
    </TableRow>
  }}
</tbody>
```

- State is plain data under one name each: `sort`, `filters`, `search`, `group`, `expanded`, `selected`, `page` (from
  1), `pageSize`, `order`, `hidden`, `pinned`, `widths`, `pinnedRows`. Read `table.state.sort`, write
  `table.set("sort", …)`, start with `defaultState`, or hold one in the app with `state` and its `on…Change`, which
  gets the new value. `table.reset()` goes back to the start.
- Column definitions hold values, never markup: branch on `column.id` for a cell with markup of its own.
- `row.data` is your row, undefined in a group's row, which has `row.group`. Both are untyped (`any`).
- Rows are followed by id: `row.id`, or what `rowId` returns. Without either, selection follows positions.
- More than a few hundred rows: `createTableWindow(table, { rowHeight })`, loop over `window.rows` and wrap them in
  `<TableBody window={window}>`. A wrapping row is measured; `rowHeight` is what most rows have.
- Don't make a component for each cell: a `<td>` with `{...tableCell(column)}` is about three times faster to create.
  With many rows on the page at once, `<tr {...tableRow(row)}>` in place of `TableRow` saves a component a row too.
- Never put a table, row or column in a `source` or a keyed equation (`x key id = …`): both wrap it, and its methods
  fail. The rows and the state may be held in a `source`.
- Pages are a Pagination:
  `<PaginationRoot page={table.page} pageCount={table.pageCount} onPageChange={page => { table.set("page", page) }}>`.
