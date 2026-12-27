// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/**
 * The text an element shows, trimmed, leaving out what is hidden from assistive technology (an indicator): the
 * label of an item that wasn't given one.
 */
export declare function elementText(element: MaybeElement): string;
/** The value an item carries (`data-value`), or undefined for anything else. */
export declare function itemValue(element: EventTarget | null | undefined): string | undefined;
/**
 * Typeahead over a list's items, per list. Returns `match`, which takes a printable key and gives the next
 * enabled item whose label starts with what was typed (`createLabelSearch`), and `reset`, which starts a new search.
 * The search starts after `current` (a value), else after the focused item of `container`.
 */
export declare function createTypeahead(): [
    (container: MaybeElement, key: string, current: string | undefined) => HTMLElement | undefined,
    () => void
];
export type Direction = "next" | "previous" | "first" | "last";
/**
 * The id of the item to highlight after `currentId` in a list navigated with `aria-activedescendant`, skipping
 * disabled items. With `loop`, moving past either end gives `undefined` (the input itself, nothing highlighted)
 * and the next move enters at the other end; without it the highlight stays on the end item.
 */
export declare function adjacentItemId(list: MaybeElement, currentId: string | undefined, direction: Direction, loop: boolean): string | undefined;
/** Scrolls the item with `id` into view inside its list, as far as needed. */
export declare function scrollItemIntoView(list: MaybeElement, id: string | undefined): void;
/** The label of the item with `id` in `list`, for an input that shows the highlighted option (inline mode). */
export declare function itemLabel(list: MaybeElement, id: string | undefined): string | undefined;
/** Clicks the item with `id`: Enter in an input chooses the highlighted option. */
export declare function clickItem(list: MaybeElement, id: string | undefined): void;
/** The value of the item with `id` in `list`, or undefined when there is no such item (it was removed). */
export declare function itemValueById(list: MaybeElement, id: string | undefined): string | undefined;
/** The id of the enabled item of `list` whose value is `value`: where the highlight starts on opening. */
export declare function itemIdByValue(list: MaybeElement, value: string | undefined): string | undefined;
/**
 * Whether an item labelled `label` passes the filter for `query`: `filter` when given, else a case- and
 * accent-insensitive "contains". An empty query matches everything.
 */
export declare function matchesFilter(filter: ((label: string, query: string) => boolean) | undefined, label: string, query: string): boolean;
/**
 * Calls `onShown` each time the popover `popup` has been shown: an item can't take focus, nor an option be scrolled
 * into view, while the popup is hidden. Listens to the `toggle` event itself, once per element: a `toggle` handler
 * passed as an element prop is re-attached whenever the part's props recompute, and the state write the native
 * popover driver makes on that same event recomputes them, so such a handler misses the event.
 */
export declare function createOnShow(popup: Accessor<MaybeElement>, onShown: () => void): void;
/**
 * While `active`, calls `onOutside` when a press starts outside every element of `inside`. For a
 * `popover="manual"` list whose anchor is an input (combobox, autocomplete): the browser's light dismiss treats a
 * press on that input as a press outside (the `source` of `showPopover()` isn't exempt), so the list can't be
 * `popover="auto"` and closes itself on a press outside instead.
 */
export declare function createOutsidePress(active: Accessor<boolean>, inside: Accessor<MaybeElement[]>, onOutside: () => void): void;
export type ItemLabel = {
    value: string;
    label: string;
};
/**
 * The label of each value: the one among `given`, else the one its item last showed, kept after the item is gone: a
 * selected value goes on being named by its label when a filter or a new answer from a server removes its item.
 * Returns the labels and `register`, which an item calls when it renders or its label changes. Nothing is unregistered,
 * because nothing needs to be: a label only names a value.
 *
 * With a `container`, the labels are read from the items in it (`data-value`, and `data-label` else the text), and
 * `register` is for an item a consumer renders some other way. An item whose label is its text measures it after it
 * renders, and an effect that passed it on to a registry would make everything that reads both the item and the
 * labels run twice for one change, the first time with the old labels (`EFFECT_RELAY_TEAR`). The labels are read when
 * the items change, from a MutationObserver, and first in a microtask: outside the flush, so readers see each change
 * once.
 *
 * A signal says that a label was registered, and the labels are put together once after it: thousands of items register
 * in one flush, and a copy of the labels for each of them would take the square of that.
 */
export declare function createLabels(given: Accessor<ItemLabel[]>, container: Accessor<MaybeElement>): [Accessor<ReadonlyMap<string, string>>, (value: string, label: string) => void];
/**
 * Calls `onChange` with the number of items (`data-bisque-item`) inside `container`, once it is set and after every
 * change to them: how a list knows it is empty, and that its items were replaced or changed value (a filter, a new
 * answer from a server), without its items registering themselves. An item that isn't rendered isn't counted. An
 * item whose element is kept with another `data-value` counts as a change too. (ReactiveScript's `for` keeps a
 * row's element only for an equal row, so this is a guard, not a case seen in the fixtures.)
 */
export declare function createItemObserver(container: Accessor<MaybeElement>, onChange: (count: number) => void): void;
/**
 * Keeps the text of `input` (a combobox's) equal to `value`, writing it only when `value` changes and differs from
 * what the input shows. A `value` prop in the input's props would be written again whenever those props recompute,
 * with whatever `value` is at that moment: a change that lands while the app's answer is still loading (the list,
 * `loading`) recomputes them before the typed text has landed, and the user's keystroke is written over.
 */
export declare function createInputValue(input: Accessor<MaybeElement>, value: Accessor<string>): void;
/** Whether `element` itself has focus (not something inside it). */
export declare function hasFocus(element: MaybeElement): boolean;
export {};
