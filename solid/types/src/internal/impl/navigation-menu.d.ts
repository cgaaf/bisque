// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/**
 * The direction from the item at `from` to the item at `to`, for `data-activation-direction`: by document order,
 * so "right" (or "down" when vertical) when `to` comes later. Undefined without both.
 */
export declare function activationDirection(from: MaybeElement, to: MaybeElement, orientation: "horizontal" | "vertical"): "left" | "right" | "up" | "down" | undefined;
/** Whether `target` (an event's related target) is inside one of `elements`. */
export declare function containsTarget(elements: MaybeElement[], target: EventTarget | null): boolean;
/** Moves focus to the first focusable element in `container`, else to the container itself. */
export declare function focusFirstIn(container: MaybeElement): void;
/**
 * Focus for an item's content (a `popover`). While `active` and `enter`: once the browser has shown `content`,
 * focus moves to its first focusable element. When it deactivates with focus inside it (or lost because the
 * browser hid what had it), focus goes back to `trigger`; content that hovering opened and closed leaves focus
 * where it was.
 */
export declare function createContentFocus(active: Accessor<boolean>, enter: Accessor<boolean>, content: Accessor<MaybeElement>, trigger: Accessor<MaybeElement>): void;
export {};
