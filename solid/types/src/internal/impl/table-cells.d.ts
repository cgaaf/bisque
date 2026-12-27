// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { Column, Row, Table } from "./table.ts";
import type { TableWindow } from "./table-view.ts";
export type TableCell = {
    row: string;
    column: string;
};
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
export declare function createTableCells(table: Accessor<Table>, options: Accessor<TableCellsOptions>): TableCells;
