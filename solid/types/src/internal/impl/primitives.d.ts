// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ActiveItem, type ListItem } from "./list-data.ts";
export { enabledKeys, endRow, firstRow, rangeBetween, renderedRows, withKeys, withoutKeys, } from "./list-data.ts";
type MaybeElement = HTMLElement | undefined;
/** How far a scroller is scrolled and how tall its viewport is, kept up to date. Both 0 until it is mounted. */
export declare function createViewport(scroller: Accessor<MaybeElement>): [Accessor<number>, Accessor<number>];
/** `rows`, in which a row that didn't change stays the same object: see `keptRows`. */
export declare function createKeptRows<T extends {
    key: string;
}>(rows: Accessor<T[]>): Accessor<T[]>;
/** Scrolls `scroller` just enough to show the row at `index` whole. */
export declare function scrollRowIntoView(scroller: MaybeElement, index: number, rowHeight: number): void;
/**
 * The active item, and how to ask for another: `first` at the start, then the one last asked for, for as long as it
 * is in the list and enabled, and then whichever takes over (`activeItem`). Asking for one that isn't there does
 * nothing.
 */
export declare function createActiveItem(items: Accessor<ListItem[]>, first: string | undefined, successors: Accessor<((key: string) => string[]) | undefined>): [Accessor<ActiveItem>, (key: string) => void];
/** The key of the row an event came from. With `itself`, only when it came from the row and not something in it. */
export declare function rowKey(target: EventTarget | null, itself: boolean): string | undefined;
/**
 * Where a key pressed on a row moves focus to, as an index: an arrow key, Home, End, PageUp, PageDown, or typing the
 * start of a label. Undefined for a key that doesn't move it. A key that would scroll the list is kept from doing so.
 */
export declare function createListKeys(): (event: KeyboardEvent, items: ListItem[], index: number, loop: boolean, list: MaybeElement) => number | undefined;
/**
 * How focus moves among items that wrap into rows, for `move` of createListFocus: the arrow keys go to the nearest
 * item in their direction on the screen, Home and End to the ends of the row, and with Control to those of the list.
 * It reads where the items are, so the number of columns may change, and right to left needs nothing more.
 *
 * With -1 for `index`, while focus is in a control beside the items, ArrowDown in a text field moves to the first. Any
 * other control has its own use for the key, and so has an input method that is composing.
 *
 * Returns the index it moves to, `index` for a key it uses that leads nowhere, or undefined for any other key.
 */
export declare function gridMove(event: KeyboardEvent, items: ListItem[], index: number, list: MaybeElement): number | undefined;
/**
 * Keeps focus on the active row while focus is in `list`: it follows the active row, also when that changed because
 * the row that had focus was removed or disabled, or when the browser drops focus from a row that was only moved in
 * the document, as WebKit does. Focus that has left the list is let go.
 *
 * Returns what moves focus from a control beside the rows to a row, now or once it is active and rendered.
 */
export declare function createRowFocus(list: Accessor<MaybeElement>, active: Accessor<ActiveItem>): (key: string) => void;
