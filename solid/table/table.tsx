// Generated from src/table/table.rx: change that.

// Table: sorting, filtering, selection, pages, groups, trees, column layout and rows by the thousand, on a native
// `<table>`.
//
// The browser already has the table: `<table>`, `<thead>`, `<tr>`, `<th>` and `<td>` carry the roles, the row and
// column counts and which header belongs to which cell. A simple table is those elements and nothing from here.
// What a data table needs beyond that is state and the rows worked out from it, which `createTable` of
// ../internal/table.js holds, and the controls that change it, which are the parts below. They are independent: a
// simple table that needs one sortable column takes `createTable`, TableHeader and TableSortTrigger.
//
// `table`, its columns and its rows are live views, so the app writes the elements and reads them where they show:
//
//   {for row in table.rows {
//     <TableRow row={row}>
//       {for column in table.columns { <td {...tableCell(column)}>{column.text(row)}</td> }}
//     </TableRow>
//   }}
//
// There is no part for a cell on purpose. A component around each one makes a table three times slower to
// create, and it would have nothing to add: `tableCell` is a plain function of the column.
//
// Never put a table, row or column in a `source` or a keyed equation: both wrap it in a store, which breaks it.
// The data and the state (`rows`, `state`) are fine there.
import { For, Show, action, createMemo, createSignal, omit, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import {
  dragColumn,
  resizeKey,
  fitColumn,
  columnWidth,
  createCheckbox,
  filterText,
} from "../internal/table.ts";
import { createInputValue } from "../../src/internal/impl/listbox.ts";
import {
  type ButtonProps,
  type InputProps,
  type SpanProps,
  type TableProps,
  type TableSectionProps,
  type TableHeaderCellProps,
  type TableRowProps,
  type PartProps,
} from "../types.tsx";
import { button, gateButtonHandlers } from "../button/button.tsx";

// The row type is `any`: `.rx` has no generics, so `row.data` and a cell's value are not checked against your data.
export type TableInstance = import("../../src/internal/impl/table.ts").Table;

export type TableColumnInstance = import("../../src/internal/impl/table.ts").Column;

export type TableRowInstance = import("../../src/internal/impl/table.ts").Row;

export type TableHeaderCell = import("../../src/internal/impl/table.ts").HeaderCell;

export type TableColumnDef = import("../../src/internal/impl/table.ts").ColumnDef;

export type TableState = import("../../src/internal/impl/table.ts").TableState;

export type TableOptions = import("../../src/internal/impl/table.ts").TableOptions;

export type TableWindowInstance = import("../../src/internal/impl/table-view.ts").TableWindow;

export type TableCellsInstance = import("../../src/internal/impl/table-cells.ts").TableCells;

export type TableRootProps = {
  table: TableInstance;
} & TableProps;

// The `<table>`. All it adds is the number of rows, for assistive technology, while only those in view are
// rendered; a table that renders all of them can be a plain `<table>`.
export function TableRoot(props: TableRootProps) {
  const rest = omit(props, "table", "children");
  return (
    <table aria-rowcount={props.table.rowCount} {...rest}>
      {props.children}
    </table>
  );
}

export type TableColumnGroupProps = {
  table: TableInstance;
};

// A `<colgroup>` that gives the columns their widths. With `table-layout: fixed` on the table, a width is set in
// this one place, whatever the number of rows, and a column without one shares what the others leave.
export function TableColumnGroup(props: TableColumnGroupProps) {
  return (
    <colgroup>
      <For each={props.table.columns}>
        {(column) => (
          <col
            data-column={column.id}
            style={{ width: column.width === undefined ? undefined : `${column.width}px` }}
          />
        )}
      </For>
    </colgroup>
  );
}

// A cell's attributes, for a `<td>`, or a `<th scope="row">` in the column that names the row. For styling:
// `data-align`, and for a pinned column `data-pinned` with the distance from that edge in `--column-offset`
// (`position: sticky; inset-inline-start: var(--column-offset)`). `data-edge` is on the last pinned column, the
// one the others scroll under.
export function tableCell(column: TableColumnInstance): PartProps {
  return {
    "data-column": column.id,
    "data-align": column.def.align,
    "data-pinned": column.pinned,
    "data-edge": column.pinnedEdge ? "" : undefined,
    style: column.pinned === undefined ? undefined : { "--column-offset": `${column.offset}px` },
  };
}

// The table's attributes when its cells can be selected (`createTableCells`): spread them on the `<table>`, and
// `tableGridCell` on each cell. The cells are one stop for the Tab key; from there the arrow keys, Home, End, Page Up and
// Page Down move between the cells, with Shift they select, and Ctrl (Command) goes to the end. A drag selects too,
// Ctrl+A selects everything and Ctrl+C copies the selection as a spreadsheet pastes it.
export function tableGrid(cells: TableCellsInstance): PartProps {
  return { role: "grid", "aria-multiselectable": "true", ...cells.handlers };
}

// A selectable cell's attributes, beside those of `tableCell`. For styling: `data-selected`, and `data-active` on
// the cell the arrow keys start from.
export function tableGridCell(
  cells: TableCellsInstance,
  row: TableRowInstance,
  column: TableColumnInstance,
): PartProps {
  return {
    tabindex: cells.isStop(row, column) ? "0" : "-1",
    "aria-selected": cells.isSelected(row, column) ? "true" : "false",
    "data-selected": cells.isSelected(row, column) ? "" : undefined,
    "data-active": cells.isActive(row, column) ? "" : undefined,
  };
}

// A heading stays with the pinned columns under it, as a header cell of their own does.
function headingCell(cell: TableHeaderCell): PartProps {
  return {
    "data-pinned": cell.first.pinned,
    "data-edge": (cell.first.pinned === "end" ? cell.first : cell.last).pinnedEdge ? "" : undefined,
    style:
      cell.first.pinned === undefined
        ? undefined
        : { "--column-offset": `${(cell.first.pinned === "end" ? cell.last : cell.first).offset}px` },
  };
}

export type TableHeaderProps = {
  // A cell of `table.headers`: a column's own header, or a heading over several columns.
  cell: TableHeaderCell;
} & TableHeaderCellProps;

// A header cell. `aria-sort` says how its column is sorted, on a sorted column only.
export function TableHeader(props: TableHeaderProps) {
  const cell = createMemo(() => props.cell);
  const rest = omit(props, "cell", "children");
  const column = createMemo(() => cell().column);
  const own = createMemo(() => (column() === undefined ? headingCell(cell()) : tableCell(column()!)));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  const sorted = createMemo(() => column()?.sorted);
  return (
    <th
      scope={column() === undefined ? "colgroup" : "col"}
      colspan={cell().colspan > 1 ? cell().colspan : undefined}
      rowspan={cell().rowspan > 1 ? cell().rowspan : undefined}
      aria-sort={sorted() === undefined ? undefined : sorted() === "asc" ? "ascending" : "descending"}
      data-sorted={sorted()}
      data-resizing={column()?.resizing ? "" : undefined}
      {...merged()}
    >
      {props.children}
    </th>
  );
}

export type TableSortTriggerOptions = {
  column: TableColumnInstance;
};

// A button that sorts by its column: ascending, descending, then not at all. With Shift held it adds the column to
// those already sorted by. Disabled for a column that can't be sorted. Put it inside the column's TableHeader,
// whose `aria-sort` tells assistive technology the result.
export function tableSortTrigger(o: Accessor<TableSortTriggerOptions>): Accessor<PartProps> {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    column().toggleSort(event.shiftKey);
  });
  const column = createMemo(() => o().column);
  const asButton = button(createMemo(() => ({ disabled: !column().canSort })));
  const own = createMemo(() => ({
    "aria-description": column().canSort ? "Sortable" : undefined,
    "data-sorted": column().sorted,
    "data-sort-place": column().sortPlace === undefined ? undefined : `${column().sortPlace}`,
    onClick: press,
  }));
  return createMemo<PartProps>(() => mergeProps(asButton(), own()));
}

export type TableSortTriggerProps = {
  column: TableColumnInstance;
} & ButtonProps;

export function TableSortTrigger(props: TableSortTriggerProps) {
  const column = createMemo(() => props.column);
  const rest = omit(props, "column", "children");
  const own = tableSortTrigger(createMemo(() => ({ column: column() })));
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => !column().canSort),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}

export type TableColumnResizerOptions = {
  column: TableColumnInstance;
};

// A handle that resizes its column. Drag it (Escape puts the width back), or focus it and press the arrow keys, with
// Shift for bigger steps, or Home and End for the smallest and largest width. A double click or Enter fits the column
// to what its cells hold. It is a focusable `separator` whose value is the width in pixels.
export function tableColumnResizer(o: Accessor<TableColumnResizerOptions>): Accessor<PartProps> {
  const focus = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    setMeasured(columnWidth(column(), event.currentTarget));
  });
  const press = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    dragColumn(column(), event);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    resizeKey(column(), event);
  });
  const fit = action(function* (
    event: MouseEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    fitColumn(column(), event.currentTarget);
  });
  const column = createMemo(() => o().column);
  // Until the table holds a width, the one on the page is the value; it is read when the handle gets focus.
  const [measured, setMeasured] = createSignal<number | undefined>(undefined);
  return createMemo<PartProps>(() => ({
    role: "separator",
    tabindex: column().canResize ? "0" : undefined,
    "aria-orientation": "vertical",
    "aria-label": "Resize column",
    "aria-valuenow": column().width ?? measured() ?? column().minWidth,
    "aria-valuemin": column().minWidth,
    "aria-valuemax": column().def.maxWidth,
    "aria-disabled": column().canResize ? undefined : "true",
    "data-disabled": column().canResize ? undefined : "",
    "data-resizing": column().resizing ? "" : undefined,
    style: { "touch-action": "none" },
    onFocus: focus,
    onPointerDown: press,
    onKeyDown: keyDown,
    onDblClick: fit,
  }));
}

export type TableColumnResizerProps = {
  column: TableColumnInstance;
} & SpanProps;

export function TableColumnResizer(props: TableColumnResizerProps) {
  const rest = omit(props, "column", "children");
  const own = tableColumnResizer(createMemo(() => ({ column: props.column })));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <span {...merged()}>{props.children}</span>;
}

export type TableBodyProps = {
  // From `createTableWindow`, to render only the rows in view: loop over its `rows` instead of the table's.
  window: TableWindowInstance;
} & TableSectionProps;

// A `<tbody>` that renders the rows in view and keeps the height of the ones it leaves out, so the scrollbar is
// that of the whole table. A table that renders every row can have a plain `<tbody>`.
export function TableBody(props: TableBodyProps) {
  const writeBody = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    window().ref(element);
  });
  const window = createMemo(() => props.window);
  const rest = omit(props, "window", "children");
  const setBody = createRef(writeBody);
  const merged = createMemo(() => mergeProps({ ref: setBody }, rest));
  return (
    <tbody {...merged()}>
      <Show when={window().before > 0}>
        <tr aria-hidden="true" style={{ height: `${window().before}px` }} />
      </Show>
      {props.children}
      <Show when={window().after > 0}>
        <tr aria-hidden="true" style={{ height: `${window().after}px` }} />
      </Show>
    </tbody>
  );
}

// A body row's attributes, for a `<tr>` of your own: what `TableRow` renders, without a component for each row.
export function tableRow(row: TableRowInstance): PartProps {
  return {
    "aria-rowindex": row.rowIndex,
    "data-row": row.id,
    "data-selected": row.selected ? "" : undefined,
    "data-expanded": row.expanded ? "" : undefined,
    "data-group": row.group === undefined ? undefined : "",
    "data-depth": row.depth > 0 ? row.depth : undefined,
    "data-pinned": row.pinned,
  };
}

export type TableRowComponentProps = {
  row: TableRowInstance;
} & TableRowProps;

// A body row. Its state is in `data-*` attributes for styling; assistive technology hears selection from the
// row's checkbox and expansion from its expand trigger. Details under a row go in a `<tr>` of their own right
// after it, with the row's id in `data-details` so that a windowed table counts their height.
export function TableRow(props: TableRowComponentProps) {
  const rest = omit(props, "row", "children");
  return (
    <tr {...tableRow(props.row)} {...rest}>
      {props.children}
    </tr>
  );
}

export type TableSelectRowProps = {
  row: TableRowInstance;
} & Omit<InputProps, "checked" | "value" | "type">;

// A checkbox that selects its row and what is under it; mixed when some of that is selected. Shift with a press
// takes every row from the last one pressed to this one. Labelled "Select row": pass an `aria-label` that names it.
// A native checkbox of its own, not a CheckboxRoot, which would bring its form behaviour to every row.
export function TableSelectRow(props: TableSelectRowProps) {
  const press = action(function* (
    event: MouseEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    row().toggleSelected(event.currentTarget.checked, event.shiftKey);
    box.settle();
  });
  const row = createMemo(() => props.row);
  const rest = omit(props, "row", "children");
  const box = createCheckbox(createMemo(() => ({ checked: row().selected, mixed: row().someSelected })));
  const own = createMemo(() => ({ "aria-label": "Select row", ref: box.ref, onClick: press }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <input type="checkbox" disabled={!row().canSelect} {...merged()} />;
}

export type TableSelectAllProps = {
  table: TableInstance;
  // Which rows the box stands for: all that pass the filters, or those on the page. Default: "all".
  scope?: "all" | "page";
} & Omit<InputProps, "checked" | "value" | "type">;

// A checkbox that selects every row that passes the filters, or every row on the page: checked when all are
// selected, mixed when some are. Labelled "Select all rows".
export function TableSelectAll(props: TableSelectAllProps) {
  const press = action(function* (
    event: MouseEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    table().selectAll(event.currentTarget.checked, onPage() ? "page" : "all");
    box.settle();
  });
  const table = createMemo(() => props.table);
  const rest = omit(props, "table", "scope", "children");
  const onPage = createMemo(() => latest(() => props.scope) === "page");
  const selection = createMemo(() => (onPage() ? table().pageSelection : table().selection));
  const box = createCheckbox(
    createMemo(() => ({ checked: selection() === "all", mixed: selection() === "some" })),
  );
  const own = createMemo(() => ({ "aria-label": "Select all rows", ref: box.ref, onClick: press }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <input type="checkbox" disabled={!table().multiple} {...merged()} />;
}

export type TableExpandTriggerOptions = {
  row: TableRowInstance;
};

// A button that shows and hides what is under its row: its children in a tree, a group's rows, or details the app
// renders while `row.expanded`. Disabled for a row with nothing under it.
export function tableExpandTrigger(o: Accessor<TableExpandTriggerOptions>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    row().toggleExpanded();
  });
  const row = createMemo(() => o().row);
  const canExpand = createMemo(() => row().canExpand);
  const asButton = button(createMemo(() => ({ disabled: !canExpand() })));
  const own = createMemo(() => ({
    "aria-expanded": canExpand() ? (row().expanded ? "true" : "false") : undefined,
    "data-expanded": row().expanded ? "" : undefined,
    onClick: press,
  }));
  return createMemo<PartProps>(() => mergeProps(asButton(), own()));
}

export type TableExpandTriggerProps = {
  row: TableRowInstance;
} & ButtonProps;

export function TableExpandTrigger(props: TableExpandTriggerProps) {
  const row = createMemo(() => props.row);
  const rest = omit(props, "row", "children");
  const own = tableExpandTrigger(createMemo(() => ({ row: row() })));
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => !row().canExpand),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}

export type TableColumnFilterProps = {
  column: TableColumnInstance;
} & Omit<InputProps, "value">;

// A text input that filters by its column. For anything else (a list of choices from `column.counts`, a range
// between the ends of `column.range`) call `column.setFilter` from a control of your own.
export function TableColumnFilter(props: TableColumnFilterProps) {
  const writeElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElementSignal(input);
  });
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    column().setFilter(event.currentTarget.value);
  });
  const column = createMemo(() => props.column);
  const rest = omit(props, "column", "children");
  const [element, setElementSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  // Written to the input only when it differs, so a filter set elsewhere (a reset button) shows, and typing
  // is never overwritten.
  createInputValue(
    element,
    createMemo(() => filterText(column().filter)),
  );
  const own = createMemo(() => ({
    disabled: column().canFilter ? undefined : true,
    "data-filtered": column().filter === undefined ? undefined : "",
    ref: setElement,
    onInput: input,
  }));
  const merged = createMemo(() =>
    mergeProps(
      own(),
      latest(() => rest),
    ),
  );
  return <input {...merged()} />;
}

export type TableSearchProps = {
  table: TableInstance;
} & Omit<InputProps, "value">;

// A search input over every column: rows are kept that have each of its words in some column.
export function TableSearch(props: TableSearchProps) {
  const writeElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElementSignal(input);
  });
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    table().set("search", event.currentTarget.value);
  });
  const table = createMemo(() => props.table);
  const rest = omit(props, "table", "children");
  const [element, setElementSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  const text = createMemo(() => table().state.search);
  createInputValue(element, text);
  const own = createMemo(() => ({
    type: "search",
    "data-filtered": text() === "" ? undefined : "",
    ref: setElement,
    onInput: input,
  }));
  const merged = createMemo(() =>
    mergeProps(
      own(),
      latest(() => rest),
    ),
  );
  return <input {...merged()} />;
}

export type TableColumnToggleProps = {
  column: TableColumnInstance;
} & Omit<InputProps, "checked" | "value" | "type">;

// A checkbox that shows and hides its column. Give it a label that names the column.
export function TableColumnToggle(props: TableColumnToggleProps) {
  const press = action(function* (
    event: MouseEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    column().toggle(event.currentTarget.checked);
    box.settle();
  });
  const column = createMemo(() => props.column);
  const rest = omit(props, "column", "children");
  const box = createCheckbox(createMemo(() => ({ checked: column().visible, mixed: false })));
  const own = createMemo(() => ({ ref: box.ref, onClick: press }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <input type="checkbox" disabled={!column().canHide} {...merged()} />;
}
