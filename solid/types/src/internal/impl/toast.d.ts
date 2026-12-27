// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/** What an app passes to `add` (and, without `id`, to `update`). */
export type ToastOptions = {
    /** Adding a toast with the id of one that is showing updates it in place and restarts its timer. */
    id?: string;
    title?: string;
    description?: string;
    /** Free-form: `"success"`, `"error"`, ... Shown as `data-type`. `"loading"` never auto-dismisses. */
    type?: string;
    /** Milliseconds before it closes by itself; `0` never. Default: the provider's `timeout`. */
    timeout?: number;
    /** `"high"` is announced at once (`role="alert"`); `"low"` politely. Default: `"low"`. */
    priority?: "low" | "high";
    /** Called when the toast starts closing. */
    onClose?: () => void;
    /** Called when it has finished animating out and left the list. */
    onRemove?: () => void;
    /** Spread on `ToastAction`; `children` is its label. */
    actionProps?: Record<string, any>;
    /** Anything the app wants to read back when it renders the toast. */
    data?: any;
};
export type ToastUpdate = Omit<ToastOptions, "id">;
/** A toast as the provider keeps it. */
export type ToastRecord = Omit<ToastOptions, "id"> & {
    id: string;
    /** True from `close` until it has animated out. */
    closing: boolean;
    /** Its measured height in px (0 while closing). */
    height: number;
    /** Changes whenever its auto-dismiss timer must start again from the full timeout. */
    timerKey: number;
};
export type ToastPromiseOptions<Value> = {
    /**
     * With an `id`, the loading toast is that toast: one still showing turns back to loading in place, so a retry
     * started from a failed toast's action button is followed by the same toast.
     */
    loading: string | ToastOptions;
    success: string | ToastUpdate | ((value: Value) => string | ToastUpdate);
    error: string | ToastUpdate | ((error: any) => string | ToastUpdate);
};
export type ToastListener = {
    add: (options: ToastOptions) => void;
    update: (id: string, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate)) => void;
    close: (id: string | undefined) => void;
};
/**
 * Adds, updates and closes toasts from anywhere: an event handler, a fetch wrapper, a plain `.ts` module. It
 * holds no toasts itself; every `ToastProvider` it is given to applies what it is told.
 */
export type ToastManager = {
    /** Returns the toast's id: the one given, or a new one. */
    add: (options: ToastOptions) => string;
    update: (id: string, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate)) => void;
    /** Without an id, closes every toast. */
    close: (id?: string) => void;
    /**
     * Shows a `"loading"` toast until `promise` settles, then turns it into a `"success"` or `"error"` one. Returns
     * the promise, still rejecting if it rejects. Each call follows its own promise, so answers that arrive out of
     * order each end their own toast. Safe to await inside an action: the loading toast shows at once.
     */
    promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>;
    subscribe: (listener: ToastListener) => () => void;
};
export declare function createToastManager(): ToastManager;
/** Calls the provider's handlers for whatever the manager is asked to do, for as long as the provider lives. */
export declare function subscribeToastManager(manager: Accessor<ToastManager>, onAdd: (options: ToastOptions) => void, onUpdate: (id: string, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate)) => void, onClose: (id: string | undefined) => void): void;
/** A record for a toast that isn't showing yet. */
export declare function newToastRecord(options: ToastOptions): ToastRecord;
/** `previous` with `updates` applied. Its timer starts again when `timeout` is given or when `restart` is true. */
export declare function updatedToastRecord(previous: ToastRecord, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate), restart: boolean): ToastRecord;
/** A toast as a part renders it: its record and where it stands in the stack. */
export type PlacedToast = ToastRecord & {
    /** Position in the list, newest first, counting toasts that are closing. */
    index: number;
    /** Position among the toasts that aren't closing; -1 while closing. */
    visibleIndex: number;
    /** The heights of the toasts in front of it, summed: where it sits when the stack is expanded. */
    offsetY: number;
    /** Beyond the provider's `limit`: kept in the list, but inert. */
    limited: boolean;
};
export declare function placeToasts(records: ToastRecord[], limit: number): PlacedToast[];
/**
 * The `onClose` (or `onRemove`) callbacks of the toasts in `records` with id `id` (every one, without an id), leaving
 * out toasts already closing when it is `onClose`. Collected now, called later (`callToasts`): the provider calls
 * them in a change of their own, by which time its records already say the toasts are closing.
 */
export declare function toastCallbacks(records: ToastRecord[], id: string | undefined, which: "onClose" | "onRemove"): (() => void)[];
/** Calls each of `callbacks`. */
export declare function callToasts(callbacks: (() => void)[]): void;
/**
 * Calls `onElapsed` after `duration` ms of time while `running` and not `paused`. Pausing keeps the time left;
 * a change of `duration` or `restartKey`, or `running` turning on, starts again from the full duration.
 */
export declare function createPausableTimeout(running: Accessor<boolean>, paused: Accessor<boolean>, duration: Accessor<number>, restartKey: Accessor<number>, onElapsed: () => void): void;
/** Whether the browser window has focus: toasts don't time out while the user is in another window. */
export declare function createWindowFocus(): Accessor<boolean>;
/**
 * While `active` (there are toasts), F6 anywhere moves focus to `viewport`; inside it, F6 or Shift+Tab on the
 * viewport itself sends focus back where it came from.
 */
export declare function createToastHotkey(active: Accessor<boolean>, viewport: Accessor<MaybeElement>): void;
/**
 * Called as a toast starts closing: if focus is inside it, moves focus to the next toast (else the previous one),
 * and when there is none, back to where F6 found it.
 */
export declare function handOffToastFocus(toast: MaybeElement): void;
/** Whether focus arrived from the keyboard: a click inside the viewport doesn't keep the stack expanded. */
export declare function isFocusVisible(target: EventTarget | null): boolean;
export declare function containsTarget(container: EventTarget | null | undefined, target: EventTarget | null): boolean;
/** The element's natural height (with any `height` the stylesheet gives it set aside), kept up to date. */
export declare function createElementHeight(element: Accessor<MaybeElement>): Accessor<number>;
/** `swipeDirection` as a list: one direction, several, or none (an empty list turns swiping off). */
export declare function swipeDirections(value: "up" | "down" | "left" | "right" | ("up" | "down" | "left" | "right")[] | undefined, fallback: ("up" | "down" | "left" | "right")[]): ("up" | "down" | "left" | "right")[];
/**
 * Keeps the viewport, a `popover="manual"` element, shown for as long as it is mounted: that puts it in the top
 * layer, above the page, with no portal. It stays shown while empty, so its live region exists before the first
 * toast does. The top layer is ordered by when each element entered it, so a modal `<dialog>` opened later would
 * cover it: when one opens, the viewport is hidden and shown again to move it back on top. (The page outside a
 * modal dialog is still inert, toasts included, until the dialog closes.)
 */
export declare function createToastLayer(viewport: Accessor<MaybeElement>): void;
/**
 * Once `active` turns on (the element has just been given its ending style), waits for the element's
 * animations and transitions to finish, then calls `onDone`: a closing toast leaves the list only when it has
 * animated out. The ending style stays on until then.
 */
export declare function createExitWait(active: Accessor<boolean>, element: Accessor<MaybeElement>, onDone: () => void): void;
export {};
