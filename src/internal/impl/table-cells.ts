// Selecting cells as a spreadsheet does: a press and a drag, the arrow keys, and copying what is selected.
//
// The table listens, not its cells: one set of handlers finds the cell from `data-row` and `data-column`, which
// TableRow and tableCell write. A cell adds only what shows that it is selected.
import { createSignal, flush, untrack, type Accessor } from "solid-js";
import type { Column, Row, Table } from "./table.ts";
import type { TableWindow } from "./table-view.ts";

export type TableCell = { row: string; column: string };
type Range = { from: TableCell; to: TableCell };
type Box = { top: number; bottom: number; left: number; right: number };

export type TableCellsOptions = {
  /** The table's window, when it has one, so that the arrow keys reach rows that aren't rendered. */
  window?: TableWindow;
  /** Whether a column's cells can be selected. Default: every column. */
  canSelect?: (column: Column) => boolean;
};

export type TableCells = {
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

const CONTROL = "a, button, input, select, textarea, label, summary, [contenteditable], [role=separator]";
/** A value that would break the lines or columns apart is quoted, as spreadsheets do. */
const quoted = (text: string) => (/[\t\n\r"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

/** The cell's element. One that a cell above spans over has none, and that cell stands for it. */
const elementOf = (element: Element, { row, column }: TableCell): HTMLElement | null => {
  const cell = `:scope > [data-column="${CSS.escape(column)}"]`;
  let line = element.querySelector(`:scope > tbody > [data-row="${CSS.escape(row)}"]`);
  while (line && !line.querySelector(cell)) line = line.previousElementSibling;
  return line?.querySelector<HTMLElement>(cell) ?? null;
};
const within = (at: number, length: number) => Math.min(Math.max(at, 0), length - 1);

export function createTableCells(table: Accessor<Table>, options: Accessor<TableCellsOptions>): TableCells {
  const [ranges, setRanges] = createSignal<Range[]>([]);
  const { internals } = untrack(table);
  const columns = internals.memo(() =>
    table().columns.filter((column) => options().canSelect?.(column) ?? true),
  );

  const across = (cell: TableCell) => columns().findIndex(({ id }) => id === cell.column);
  const boxOf = ({ from, to }: Range): Box | undefined => {
    const [a, b] = [internals.placeOnPage(from.row), internals.placeOnPage(to.row)];
    const [c, d] = [across(from), across(to)];
    if (Math.min(a, b, c, d) < 0) return undefined;
    return { top: Math.min(a, b), bottom: Math.max(a, b), left: Math.min(c, d), right: Math.max(c, d) };
  };
  /** The cell in the document for `cell`: where a cell above spans over it, that one. */
  const standing = (cell: TableCell | undefined) => {
    const rows = internals.rendered();
    let at = cell ? rows.findIndex(({ id }) => id === cell.row) : -1;
    if (!cell || at < 0) return cell;
    while (at > 0 && internals.span(cell.column, rows[at].id) === 0) at--;
    return { row: rows[at].id, column: cell.column };
  };
  const boxes = internals.memo(() => ranges().flatMap((range) => boxOf(range) ?? []));
  const active = internals.memo(() => ranges().at(-1)?.to);
  const shownActive = internals.memo(
    () => standing(active()),
    (a, b) => a?.row === b?.row && a?.column === b?.column,
  );
  const stop = internals.memo(() => {
    const rows = internals.rendered();
    const list = columns();
    if (rows.length === 0 || list.length === 0) return undefined;
    const now = shownActive();
    const row = rows.find(({ id }) => id === now?.row) ?? rows[0];
    const column = list.find(({ id }) => id === now?.column) ?? list[0];
    return `${column.id} ${row.id}`;
  });
  /** The selected cells of the page by row, each row's columns in order; a cell in two ranges is there once. */
  const cells = internals.memo(() => {
    const rows = new Map<number, Set<number>>();
    for (const { top, bottom, left, right } of boxes())
      for (let row = top; row <= bottom; row++) {
        const of = rows.get(row) ?? new Set();
        rows.set(row, of);
        for (let column = left; column <= right; column++) of.add(column);
      }
    return [...rows].toSorted(([a], [b]) => a - b);
  });

  const select = (from: TableCell, to = from, add = false) =>
    void setRanges((now) => [...(add ? now : []), { from, to }]);
  /** Moves the end of the last range: what Shift and a drag do. */
  const extend = (to: TableCell) =>
    void setRanges((now) => [...now.slice(0, -1), { from: now.at(-1)?.from ?? to, to }]);

  const cellOf = (target: EventTarget | null): TableCell | undefined => {
    const cell = (target as Element | null)?.closest("[data-column]");
    const row = cell?.closest("tbody > [data-row]")?.getAttribute("data-row");
    const column = cell?.getAttribute("data-column");
    if (row == null || column == null || !untrack(columns).some(({ id }) => id === column)) return undefined;
    return { row, column };
  };
  const focus = (element: Element, to: TableCell) => {
    untrack(options).window?.scrollTo(to.row);
    flush();
    const cell = elementOf(element, to);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const cellAt = (row: number, column: number): TableCell | undefined => {
    const page = internals.onPage();
    const list = columns();
    if (page.length === 0 || list.length === 0) return undefined;
    return {
      row: internals.idAt(page[within(row, page.length)]),
      column: list[within(column, list.length)].id,
    };
  };
  /** Where a key leads from the active cell. */
  const destination = (event: KeyboardEvent, forwards: 1 | -1): TableCell | undefined => {
    const from = active();
    // Off the page, or on a column hidden since: -1, which leads back to the edge.
    const row = from ? internals.placeOnPage(from.row) : -1;
    const column = from ? across(from) : 0;
    // A joined cell is left at its edges.
    const cell = shownActive();
    const top = cell ? internals.placeOnPage(cell.row) : row;
    const bottom = cell ? top + internals.span(cell.column, cell.row) - 1 : row;
    const whole = event.ctrlKey || event.metaKey;
    switch (event.key) {
      case "ArrowDown":
        return cellAt(whole ? Infinity : bottom + 1, column);
      case "ArrowUp":
        return cellAt(whole ? 0 : top - 1, column);
      case "ArrowRight":
        return cellAt(row, whole ? forwards * Infinity : column + forwards);
      case "ArrowLeft":
        return cellAt(row, whole ? -forwards * Infinity : column - forwards);
      case "Home":
        return cellAt(whole ? 0 : row, 0);
      case "End":
        return cellAt(whole ? Infinity : row, Infinity);
      case "PageDown":
        return cellAt(Math.max(row + 10, bottom + 1), column);
      case "PageUp":
        return cellAt(Math.min(row - 10, top - 1), column);
      default:
        return undefined;
    }
  };

  const result: TableCells = {
    get active() {
      return active();
    },
    get count() {
      return cells().reduce((sum, [, of]) => sum + of.size, 0);
    },
    isSelected: (row, column) => {
      if (boxes().length === 0) return false;
      const at = internals.placeOnPage(row.id);
      const last = at + column.span(row) - 1;
      const place = columns().indexOf(column);
      return boxes().some(
        ({ top, bottom, left, right }) => top <= last && at <= bottom && left <= place && place <= right,
      );
    },
    isActive: (row, column) => shownActive()?.row === row.id && shownActive()?.column === column.id,
    select,
    clear: () => void setRanges([]),
    get text() {
      const page = internals.onPage();
      return cells()
        .map(([row, of]) => {
          const shown = table().row(internals.idAt(page[row]));
          return [...of]
            .toSorted((a, b) => a - b)
            .map((column) => quoted(columns()[column].text(shown)))
            .join("\t");
        })
        .join("\n");
    },
    isStop: (row, column) => stop() === `${column.id} ${row.id}`,
    handlers: {
      onFocusIn: (event) => {
        const cell = cellOf(event.target);
        if (!cell || (event.target as Element).closest(CONTROL)) return;
        const now = untrack(shownActive);
        // The end of a selection made here is active already; another cell was reached with Tab or a screen reader.
        if (now?.row !== cell.row || now.column !== cell.column) select(cell);
      },
      onMouseDown: (event) => {
        const cell = cellOf(event.target);
        if (!cell || event.button !== 0 || (event.target as Element).closest(CONTROL)) return;
        // Or the press would select text as it is dragged.
        event.preventDefault();
        const element = event.currentTarget as Element;
        if (event.shiftKey) extend(cell);
        else select(cell, cell, event.ctrlKey || event.metaKey);
        focus(element, cell);
        const done = new AbortController();
        const over = (to: MouseEvent) => {
          const next = cellOf(to.target);
          if (!next || !element.contains(to.target as Node)) return;
          extend(next);
          focus(element, next);
        };
        element.addEventListener("mouseover", over as EventListener, { signal: done.signal });
        addEventListener("mouseup", () => done.abort(), { signal: done.signal });
      },
      onKeyDown: (event) => {
        const element = event.currentTarget as Element;
        // A control in a cell has its own keys.
        if (!cellOf(event.target) || (event.target as Element).closest(CONTROL)) return;
        if (event.key === "Escape") {
          // With one cell there is nothing to undo here, and the key may be a dialog's.
          if (untrack(() => result.count) <= 1) return;
          setRanges((now) => now.slice(-1).map(({ to }) => ({ from: to, to })));
        } else if (event.key === "a" && (event.ctrlKey || event.metaKey)) {
          const [from, to] = untrack(() => [cellAt(0, 0), cellAt(Infinity, Infinity)]);
          // The active cell stays, so the page doesn't scroll to the table's last one.
          if (from && to) select(to, from);
        } else {
          const to = untrack(() => destination(event, element.matches(":dir(rtl)") ? -1 : 1));
          if (!to) return;
          if (event.shiftKey) extend(to);
          else select(to);
          focus(element, to);
        }
        event.preventDefault();
      },
      onCopy: (event) => {
        if (
          untrack(boxes).length === 0 ||
          (event.target as Element).closest?.("input, textarea, [contenteditable]")
        )
          return;
        event.clipboardData?.setData(
          "text/plain",
          untrack(() => result.text),
        );
        event.preventDefault();
      },
    },
  };
  return result;
}
