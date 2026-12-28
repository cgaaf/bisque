// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Runs an element's exit animation, then calls `done`.
 *
 * No engine but Chrome can animate a top-layer element out natively yet (`overlay`, and `display` transitions in
 * Firefox), so the element is closed late instead: it gets `data-ending-style`, its transitions and animations
 * run, and only then is it closed. A stylesheet animates out from `[data-ending-style]` and in with
 * `@starting-style`. Returns a function that abandons the exit (the element was reopened).
 */
export declare function animateOut(element: HTMLElement, done: () => void): () => void;
/**
 * Calls `then` once `el` is in the page, at once if it is. The effects of content that a `Loading` holds back run
 * before the content is attached, and the browser opens nothing that isn't. Returns a function that stops waiting.
 */
export declare function whenConnected(el: HTMLElement, then: () => void): () => void;
export type DialogCloseReason = "escape-key" | "outside-press" | "close";
/**
 * Keeps a `<dialog>` in step with `open`: `showModal()` (or `show()` when not `modal`) to open, and `close()`
 * after its exit animation.
 *
 * Every way the browser closes it by itself is stopped before it happens and reported through `onRequestClose`
 * instead, so a controlled dialog stays open until its owner agrees, and a close that goes ahead runs the exit
 * animation: Escape (the `cancel` event, also fired by `command="request-close"`), a press on the backdrop, the
 * submit of a `<form method="dialog">` (or a `formmethod="dialog"` button), and a `command="close"` button (the
 * `command` event). The submit and `command` events can be cancelled in all three engines; `beforetoggle` can't be
 * when a dialog closes, in any of them. The button's value still becomes the dialog's `returnValue` when it
 * closes. Only a script calling `close()` itself can't be stopped: that is reported after the fact, and the
 * element is opened again if the owner keeps `open` true.
 *
 * A modal dialog locks the page's scroll for as long as the element is open, which includes its exit animation.
 * Releasing it when `open` turns false would bring the page's scrollbar back while the dialog is still on screen,
 * and the dialog, centred in the viewport, would jump sideways by half the scrollbar's width as it leaves.
 *
 * Returns the same as `createNativePopover`.
 */
export declare function createNativeDialog(element: Accessor<HTMLDialogElement | undefined>, open: Accessor<boolean>, modal: Accessor<boolean>, onRequestClose: (reason: DialogCloseReason) => void): [built: Accessor<boolean>, present: () => void];
/**
 * Keeps a `popover` element in step with `open`, and reports when the browser opened or closed it.
 *
 * With `popover="auto"` the browser closes the popup itself on Escape and on a press outside (light dismiss),
 * and opens it from a `popovertarget` button. Those can't be vetoed, so they are reported after the fact through
 * `onOpenChange`; if the owner's state then disagrees (a controlled `open` that didn't change), the element is
 * put back to match. Opening passes `source`, which makes that element the popup's implicit CSS anchor. It does
 * not protect the source from light dismiss: only a `popovertarget` button is exempt, so a popup opened from
 * anything else (a combobox's input) that must survive a press on it uses `popover="manual"`.
 *
 * Nothing here animates the popup out: a light dismiss can't be delayed, so exit animation is left to CSS where
 * the engine supports it (`transition-behavior: allow-discrete` with `overlay`). `@starting-style` animates it
 * in everywhere.
 *
 * Returns whether its content is to be rendered (`createContent`), and `present`: builds the content and shows the
 * popup if it is open. The owner calls it before it reports an opening, so that a consumer's handler finds both.
 */
export declare function createNativePopover(element: Accessor<HTMLElement | undefined>, open: Accessor<boolean>, source: Accessor<HTMLElement | undefined>, onOpenChange: (open: boolean) => void): [built: Accessor<boolean>, present: () => void];
/** Whether `when` has ever been true: for a popup that needs its content before it opens. */
export declare function createOnce(when: Accessor<boolean>): Accessor<boolean>;
export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
/** Where a popup goes against its anchor, as its part takes it from the consumer. */
export type PlacementProps = {
    side?: Side;
    align?: Align;
    sideOffset?: number;
    alignOffset?: number;
};
/** What the props below need of a popover's state (`PopoverState` in ../popover.rx). */
type PopupState = {
    popupId: string;
    mounted: () => boolean;
    placement: Placement | undefined;
    setPopup: (element: HTMLElement) => void;
};
/**
 * The props of a popup element: its id, `popover` mode, side, inline placement and ref. `side` and `align` are the
 * part's defaults for what `place` leaves out.
 *
 * One memo for all of it, compared by content: the state object is rebuilt whenever the popup opens or closes, and a
 * page has a popup in every row of its lists.
 */
export declare function createPopupProps(popover: Accessor<PopupState>, mode: "auto" | "manual", place: Accessor<PlacementProps>, side: () => Side, align: Align): Accessor<any>;
export type Placement = {
    side: Side;
    /** The point of the popup's edge nearest the anchor's centre, in pixels from the popup's padding box. */
    x: number;
    y: number;
};
/**
 * Where the browser placed the popup against its anchor: undefined until it first opens, or while it overlaps the
 * anchor. A close keeps the last measurement. A closed popup can still be on screen while it animates out
 * (`display` and `overlay` transitions with `allow-discrete`), and dropping the placement there put an arrow in
 * the popup's corner, unrotated, for the length of the exit. A popup that reopens also starts from where it was.
 * It is not cleared once the exit ends: that write would rebuild every part's props for nothing, since the popup
 * isn't rendered by then.
 *
 * CSS anchor positioning flips a popup that doesn't fit (`position-try-fallbacks`) without telling anyone, so the
 * side is read back from the layout: the popup is on the side whose anchor edge it lies wholly beyond. The same
 * two boxes give the arrow its place; `anchor()` can't, because no engine resolves it correctly for an element
 * inside a popover. It is measured when the popup opens, when its own transitions and animations end, and after a
 * scroll, a window resize, or a size change of either element. A layout shift that moves the anchor some other way is not seen until one of those
 * happens.
 */
export declare function createPlacement(element: Accessor<HTMLElement | undefined>, anchor: Accessor<HTMLElement | undefined>, open: Accessor<boolean>): Accessor<Placement | undefined>;
/**
 * The inline style of an arrow inside an anchored popup: its centre on the popup's edge that faces the anchor,
 * level with the anchor's centre. A stylesheet rotates or offsets it from there (`[data-side]`).
 */
export declare function arrowStyle(placement: Placement | undefined): Record<string, string>;
export {};
