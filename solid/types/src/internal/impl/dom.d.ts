// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export declare function tabbables(container: HTMLElement): HTMLElement[];
export declare function focusElement(element: MaybeElement): void;
/** Activates an element as a click would: for Enter and Space on an item that is not a native button. */
export declare function clickElement(element: MaybeElement): void;
export type TransitionStatus = "starting" | "ending" | undefined;
/**
 * Keeps an element mounted while it animates out.
 *
 * `mounted` is true while `present` is, and stays true after `present` turns false until the element's CSS
 * transitions and animations have finished. `status` is `"starting"` for the first frame after it appears and
 * `"ending"` while it leaves: parts put them on the element as `data-starting-style` and `data-ending-style`, the
 * hooks a stylesheet animates from and to.
 */
export declare function createPresence(present: Accessor<boolean>, element: Accessor<MaybeElement>): [Accessor<boolean>, Accessor<TransitionStatus>];
/**
 * While `active`, keeps focus inside `container` when the element that had it is removed.
 *
 * Content inside an open popup or panel can be replaced while the user is in it: a `loading` region shows its
 * fallback, an `errored` region swaps the content for the error (or the error for the content, after a retry), a
 * menu's items arrive. The browser then drops focus to the `<body>`, which takes a keyboard user out of the popup
 * (and out of a modal dialog's focus containment). This moves it to the container's first tabbable element, or to
 * the container itself when that is focusable. It acts only when focus has actually been lost: a removal that
 * leaves focus somewhere else is left alone. And when the container has focus itself only because it had nothing
 * focusable (a modal `<dialog>` opened while its content was loading), focus moves to the content when it arrives.
 * An `autofocus` element that arrives after the opening takes focus as it would have then, unless focus has moved.
 */
export declare function createKeptFocus(container: Accessor<MaybeElement>, active: Accessor<boolean>): void;
/**
 * Stops the page behind a modal from scrolling until the returned function is called (once; later calls do
 * nothing). Several locks may be held at once: the page scrolls again when the last one goes.
 *
 * `overflow: hidden` on the root takes its scrollbar away, and where scrollbars take space (Windows, Linux, macOS
 * with "always show scrollbars") the page would widen by that much and its content shift sideways. While locked
 * the root keeps that space with `scrollbar-gutter: stable`, or padding where the engine drops the gutter. Only
 * when it had a scrollbar taking space: a gutter on a page without one would shift it the other way. A gutter the
 * app set itself is left alone.
 */
export declare function lockScroll(): () => void;
export {};
