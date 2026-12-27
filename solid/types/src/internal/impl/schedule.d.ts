// Generated from src: change that.

import { type Accessor } from "solid-js";
type Any = any;
export type ScheduleOptions = {
    /** What each row stands for: a week, a person. Its key is `rowId`, or else its `id` or `key`. */
    rows: readonly Any[];
    /** What each column stands for: a weekday, a date. */
    columns: readonly Any[];
    /** Everything there is to show, in the order it has within a cell. Its key is `itemId`, or else its `id` or `key`. */
    items: readonly Any[];
    /** The key of the cell where a row and a column meet, such as a date. No two cells may have the same. */
    cellId: (row: Any, column: Any) => string;
    /** The key of the cell an item is in, or of each, when it is in several. */
    cellOf: (item: Any) => string | readonly string[];
    rowId?: (row: Any) => string;
    itemId?: (item: Any) => string;
    /** A name for how items are drawn now, such as "compact". Items have other heights in another layout, and move to
     * their new places when it changes. */
    layout?: string;
};
type Room = {
    "padding-block": string;
};
export type Schedule = {
    /** The rows to render: those in view and a few around them. */
    readonly rows: ScheduleRow[];
    /** The columns, as given. */
    readonly columns: readonly Any[];
    /** How many rows there are, rendered or not. */
    readonly rowCount: number;
    /** The style that keeps the room of the rows left out before and after them. */
    readonly room: Room & {
        "transition-property": string;
    };
    /** For the element the rows are in. */
    ref: (body: HTMLElement) => void;
    /** Scrolls just far enough to show an item, or the top of a row. */
    scrollTo: (to: {
        row: string;
        item?: string;
    }) => void;
};
export type ScheduleRow = {
    readonly id: string;
    /** Its place among all rows, from 0. */
    readonly index: number;
    /** The app's own row. */
    readonly data: Any;
    readonly cells: ScheduleCell[];
};
export type ScheduleCell = {
    readonly id: string;
    /** Its column's place, from 0, and the app's own column. */
    readonly index: number;
    readonly column: Any;
    readonly row: ScheduleRow;
    /** How many items it holds, and those to render. */
    readonly count: number;
    readonly items: ScheduleItem[];
    /** The style that keeps the room of the items left out before and after them. */
    readonly room: Room;
};
export type ScheduleItem = {
    readonly id: string;
    /** The app's own item. */
    readonly data: Any;
    readonly cell: ScheduleCell;
};
export declare function createSchedule(input: Accessor<ScheduleOptions>): Schedule;
export {};
