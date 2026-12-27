// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/**
 * A listbox's value as a list: `value` is a string (single selection), a list (multiple), or null or undefined for
 * none. Always a new array, so a source seeded from it never aliases the consumer's.
 */
export declare function selectionValues(value: string | string[] | null | undefined): string[];
/** The values of the enabled options, in document order: what Ctrl+A selects. */
export declare function enabledValues(list: MaybeElement): string[];
/**
 * The values of the enabled options from the one holding `from` to the one holding `to`, both included, in document
 * order whichever comes first: a range from the anchor. When `from` names no enabled option (it was removed or
 * disabled), the range is `to` alone.
 */
export declare function valuesBetween(list: MaybeElement, from: string, to: string): string[];
/** The value of the enabled option of `list` that has focus, or undefined when focus is elsewhere. */
export declare function focusedValue(list: MaybeElement): string | undefined;
/**
 * Puts a listbox's Tab stop back on its first selected option each time focus leaves the list, as the APG listbox
 * asks ("focus is set on the selected option"). `createRovingFocus` (`tabStop: true`) makes the option last focused
 * the Tab stop, which is right while focus is inside; this runs only once it has left, and only when an enabled
 * option is selected (`data-bisque-current`), so a list with nothing selected keeps the option last focused.
 */
export declare function createSelectedTabStop(container: Accessor<MaybeElement>): void;
export {};
