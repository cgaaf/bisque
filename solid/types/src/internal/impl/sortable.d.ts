// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type SortableReason = "pointer" | "keyboard";
/** A place in a list: the list's id (`""` for a Root outside a group) and the index in its order. */
export type SortablePosition = {
    list: string;
    index: number;
};
/** What the drag callbacks receive. `to` is where the item would land (on drop, where it landed). */
export type SortableDragDetails = {
    id: string;
    from: SortablePosition;
    to: SortablePosition;
    reason: SortableReason;
};
/** What the announcement texts are written from. `position` counts from 1. */
export type SortableMessageDetails = {
    id: string;
    /** The item's `aria-label`, else its text. */
    label: string;
    position: number;
    total: number;
    list: string;
    /** The list's `aria-label` (or the text of its `aria-labelledby`), else its id. */
    listLabel: string;
    /** The list is one of several in a SortableGroup, so the texts name it. */
    grouped: boolean;
};
export type SortableMessages = {
    /** Read after a handle's name: how to use it from the keyboard. */
    instructions: string;
    /** What a handle is announced as, in place of "button". */
    roleDescription: string;
    pickedUp: (details: SortableMessageDetails) => string;
    moved: (details: SortableMessageDetails) => string;
    dropped: (details: SortableMessageDetails) => string;
    cancelled: (details: SortableMessageDetails) => string;
};
export type SortableOffset = {
    x: number;
    y: number;
};
export type SortableDropSide = "before" | "after";
/** What the parts read while a drag is on. Every field tracks. */
export type SortableDragState = {
    /** The id of the item being dragged. */
    active: string | undefined;
    reason: SortableReason | undefined;
    /** The list it came from, and the list it would land in. */
    source: string | undefined;
    over: string | undefined;
    /** Where it would land in `over`, counted without it. */
    index: number;
    /** The dragged item's offset from where it rests, in px. */
    x: number;
    y: number;
    /** The offset of each item moved out of the way, by id. */
    offsets: Record<string, SortableOffset>;
    /** The item the dragged one would land beside, and on which side; for an indicator line. */
    target: string | undefined;
    side: SortableDropSide | undefined;
};
export type SortableOptions = {
    disabled: boolean;
    messages: SortableMessages;
};
/** `order` with `id` moved to `index` (counted without it). The same array when nothing moves. */
export declare function moveInOrder(order: readonly string[], id: string, index: number): string[];
/** The lists with `id` taken out of whichever holds it and put into `list` at `index` (counted without it). */
export declare function moveInLists(lists: Readonly<Record<string, readonly string[]>>, id: string, list: string, index: number): Record<string, string[]>;
export declare function sameOrder(a: readonly string[] | undefined, b: readonly string[] | undefined): boolean;
export declare function sameLists(a: Readonly<Record<string, readonly string[]>> | undefined, b: Readonly<Record<string, readonly string[]>> | undefined): boolean;
/** What `cachedOrder` remembers for one list: the order it last gave. */
export type OrderCache = {
    last: string[] | undefined;
};
export declare function createOrderCache(): OrderCache;
/**
 * `order`, as the same array as last time while its content is the same. A drop changes the owner's value more than
 * once with equal content (the list's draft, the owner's write, the draft cleared), and in a group every list's
 * order is rebuilt each time; without this, every part reading an order would rebuild its props each time for
 * nothing. (A Solid memo with `equals` does this too, but read from `.rx` through a `ref` result it broke the docs
 * build's first render, so the cache is a plain object.)
 */
export declare function cachedOrder(cache: OrderCache, order: readonly string[]): string[];
/** A copy of a group's value, so a source seeded from the consumer's object doesn't alias it. */
export declare function copyLists(lists: Readonly<Record<string, readonly string[]>> | undefined): Record<string, string[]>;
export declare const DEFAULT_MESSAGES: SortableMessages;
/** The given texts over the English defaults. */
export declare function sortableMessages(messages: Partial<SortableMessages> | undefined): SortableMessages;
/**
 * Drag and drop reordering inside `container`: a Root outside a group, or a Group's element. Items, handles and
 * lists are found in the DOM by their `data-bisque-sortable-*` attributes. The pointer drags from a handle (or an
 * item that is its own handle); the keyboard picks up from one with Space or Enter. Each callback is the owner's
 * hook for that moment; `announce` gets the text for the live region. Returns the drag's state for the parts.
 */
export declare function createSortable(container: Accessor<MaybeElement>, options: Accessor<SortableOptions>, onStart: (details: SortableDragDetails) => void, onOver: (details: SortableDragDetails) => void, onDrop: (details: SortableDragDetails) => void, onCancel: (details: SortableDragDetails) => void, announce: (text: string) => void): SortableDragState;
export {};
