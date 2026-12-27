// Generated from src: change that.

export interface ListItem {
    key: string;
    label?: string;
    disabled?: boolean;
}
/**
 * The keys from `from` to `to`, both included, in the list's order whichever comes first: a range from an anchor.
 * When `from` isn't in the list (it was removed or disabled), the range is `to` alone.
 */
export declare function rangeBetween(keys: string[], from: string, to: string): string[];
/** The keys of the items that aren't disabled, in order. */
export declare function enabledKeys(items: ListItem[]): string[];
/** `selected`, and after it the keys of `added` it didn't have. */
export declare function withKeys(selected: string[], added: string[]): string[];
/** `selected` without the keys of `removed`. */
export declare function withoutKeys(selected: string[], removed: string[]): string[];
export type Move = "next" | "previous" | "first" | "last" | "page-next" | "page-previous";
/**
 * The item a move from `index` lands on: always an enabled one, or -1 when there is none. With `loop`, `next` and
 * `previous` go round the ends; without it they stay. A page is `page` rows, and stops at the last enabled item.
 */
export declare function movedIndex(items: ListItem[], index: number, move: Move, loop: boolean, page: number): number;
export interface ActiveItem {
    key: string | undefined;
    /** Where it is in the list; -1 when nothing is active. */
    index: number;
}
/**
 * Which item is active once the list has changed. It is still the same one, wherever it moved to. If it is gone or
 * disabled, the first of its `successors` that is in the list and enabled takes over, else the nearest enabled item
 * to where it was; with none before it, the first enabled one is.
 */
export declare function activeItem(items: ListItem[], before: ActiveItem | undefined, successors?: (key: string) => string[]): ActiveItem;
/** The first row to render of `count` rows of `rowHeight`, scrolled to `top` in a viewport of `height`. */
export declare function firstRow(top: number, height: number, rowHeight: number, count: number, overscan: number): number;
/** The row after the last one to render: see `firstRow`. */
export declare function endRow(top: number, height: number, rowHeight: number, count: number, overscan: number): number;
/** The rows from `start` to `end`, and `keep` in its place in the order when it is a row outside them. */
export declare function renderedRows(start: number, end: number, keep: number | undefined, count: number): number[];
/**
 * `rows`, with each row that is as it was in `before` replaced by that same object, and `before` itself when every
 * one is: what is computed from them isn't computed again.
 */
export declare function keptRows<T extends {
    key: string;
}>(rows: T[], before: T[] | undefined): T[];
/**
 * Typeahead over any list. Returns `find`, which takes a printable key and gives the index of the next item whose
 * label starts with what was typed, and `reset`, which starts a new search. An item that can't be found has no label.
 *
 * Typing within 500 ms of the last key extends the search; the same letter again cycles through the items that
 * start with it. The search starts after `index`, the current item (-1 for none).
 */
export declare function createLabelSearch(): [
    (key: string, count: number, index: number, labelAt: (index: number) => string | undefined) => number,
    () => void
];
