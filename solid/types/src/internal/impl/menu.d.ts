// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type MenuInitialFocus = "none" | "container" | "first-item" | "last-item";
/**
 * Runs `callback` once `popup` is shown (`:popover-open`): at once if it is, else on its next `toggle` to open.
 * Focus can't move into a popover the browser hasn't shown yet, and the effect that shows it may run after the
 * one that wants to focus it. Returns what cancels the wait.
 */
export declare function whenShown(popup: HTMLElement, callback: () => void): () => void;
/**
 * Focus for a menu popup. While it is open: focus moves into the popup once the browser has shown it (`initialFocus`;
 * `"none"` leaves it where it is, for a submenu opened by hover). When it closes, focus goes to the trigger
 * (else, or when that can't take focus, to what had focus before), but only if `restore` is true and focus
 * is still inside the popup (a submenu's popup is inside its parent's) or nowhere: a menu that closes because a
 * neighbouring menubar menu opened, a submenu closing because the highlight moved on in its parent, or a submenu
 * closing with the rest of its tree, leaves focus alone.
 *
 * The browser restores focus itself when a popover closes, but not consistently: in no engine does closing a
 * nested popover with Escape return focus to the item that opened it.
 */
export declare function createMenuFocus(popover: Accessor<{
    open: boolean;
    popup: MaybeElement;
    trigger: MaybeElement;
}>, initialFocus: Accessor<MenuInitialFocus>, restore: () => boolean): void;
/**
 * Runs `open` in a later task, once the pointer that is down (a finger resting for a long press, a button held
 * for a `contextmenu`) has been released or cancelled.
 *
 * In every engine, the release of a press that began outside an open `popover="auto"` closes it, even one shown
 * while the press was held (Chromium leaves the right button out of this; Firefox and Safari don't). So a popup
 * opened on the press itself would be closed again by its own release. The later task also lets a close made in
 * the same run (the menu was already open) take effect before the reopen.
 */
export declare function afterRelease(open: () => void): void;
/**
 * `afterRelease` for a `contextmenu` event: waits for the button that raised it, or only for the next task when
 * no button is down (the platform raised it on release, as Windows does).
 */
export declare function afterPointerRelease(event: MouseEvent, open: () => void): void;
/**
 * Calls `onLongPress` with the touch point when one finger rests on `element` for `delay` ms without moving more
 * than 10px. A second finger, a move or the finger lifting cancels it.
 */
export declare function createLongPress(enabled: Accessor<boolean>, element: Accessor<MaybeElement>, delay: number, onLongPress: (x: number, y: number) => void): void;
/**
 * The item of `bar` (a menubar) `direction` steps from `from`, skipping disabled ones; with `loop`, wrapping at the
 * ends. Undefined when there is no other item.
 */
export declare function adjacentItem(bar: MaybeElement, from: MaybeElement, direction: number, loop: boolean): HTMLElement | undefined;
/** The point a context menu opened from the keyboard appears at: the bottom-left corner of `element`. */
export declare function elementCorner(element: MaybeElement): {
    x: number;
    y: number;
};
export {};
