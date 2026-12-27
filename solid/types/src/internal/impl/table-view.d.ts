// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { Column, Row, Table } from "./table.ts";
export type TableWindowOptions = {
    /** The height of a row, in pixels. A row that turns out to have another (it wraps, or shows its details) is
     * measured, and the scrollbar follows. */
    rowHeight: number;
    /** Rows rendered beyond each edge of the view. Default: 6. */
    overscan?: number;
};
export type TableWindow = {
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
/** The heights of a list's rows added up, where most have the same height. */
export declare class Heights {
    #private;
    constructor(rowHeight: number, others: {
        at: number;
        height: number;
    }[]);
    /** Where the row at `at` starts. */
    startOf(at: number): number;
    /** The row that `y` is in, of `count` rows; the last one when it is past them. */
    rowAt(y: number, count: number): number;
}
/** The rows to render, from `start` up to `end`: those between `top` and `top + height`, and some beyond each edge. */
export declare function rangeIn(heights: Heights, count: number, view: {
    top: number;
    height: number;
}, overscan: number): {
    start: number;
    end: number;
};
/** The rows of a table's page that are in view, inside whatever scrolls the table: an element, or the page. */
export declare function createTableWindow(table: Accessor<Table>, options: Accessor<TableWindowOptions>): TableWindow;
/** A column's width: what the table holds for it, or as its header is on the page. */
export declare function columnWidth(column: Column, from: Element): number;
/** Resizes a column by its handle, from the press to the release. Escape puts the width back. */
export declare function dragColumn(column: Column, event: PointerEvent): void;
/** The keyboard's way to resize, from the handle: the arrow keys by 10 pixels (with Shift, 50), Home and End to the
 * smallest and largest width, Enter to fit what the column holds. */
export declare function resizeKey(column: Column, event: KeyboardEvent): void;
/** Makes a column as wide as the widest of its cells in the document, which carry its id in `data-column`. */
export declare function fitColumn(column: Column, from: Element): void;
export type CheckboxState = {
    checked: boolean;
    mixed: boolean;
};
/** A native checkbox that shows what the table says: `ref` is for the input. After a press, which the browser shows
 * on its own, `settle` puts the box back to that, in case the app refused the change. */
export declare function createCheckbox(state: Accessor<CheckboxState>): {
    ref: (box: HTMLInputElement) => void;
    settle: () => void;
};
