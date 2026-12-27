// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type RovingOptions = {
    orientation: "horizontal" | "vertical";
    /** Whether the arrow keys wrap around at the ends. */
    loop: boolean;
    /** Moves focus to an item by typing the start of its text: what `createTypeahead` returns. */
    typeahead?: (key: string, items: HTMLElement[], index: number) => number;
    /**
     * Whether the list is one Tab stop (tabs, toolbar, radio group): one item has `tabindex="0"`, the others
     * `-1`. That item is the one marked `data-bisque-current`, else the last one focused, else the first.
     * In a popup (menu, listbox) this is false and the part gives every item `tabindex="-1"`.
     */
    tabStop: boolean;
    /** Whether a key is left alone, for a list that can have text fields in it: `staysInField`. */
    skips?: (event: KeyboardEvent, step: number) => boolean;
};
/** The focusable items of `container`, in document order, leaving out those of a list nested inside it. */
export declare function listItems(container: HTMLElement): HTMLElement[];
/** Moves focus to the first, last or current (`data-bisque-current`) item of a list. */
export declare function focusListItem(container: MaybeElement, which: "first" | "last" | "current"): void;
/**
 * For `skips`: whether a key belongs to the text field it was pressed in, which is any but an arrow key with no text
 * left to cross. The field's handler can't stop the list's: Solid delegates `onKeyDown` to the document, which runs
 * after it.
 */
export declare function staysInField({ target, shiftKey }: KeyboardEvent, step: number): boolean;
/** For `skips`: a toolbar moves by the arrow keys alone. */
export declare const skipsInToolbar: (event: KeyboardEvent, step: number) => boolean;
/** For `typeahead`: the place of the item whose text starts with what was typed, or -1. */
export declare function createTypeahead(): (key: string, items: HTMLElement[], index: number) => number;
export declare function createRovingFocus(container: Accessor<MaybeElement>, options: Accessor<RovingOptions>): void;
export {};
