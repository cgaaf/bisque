// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type SwipeDirection = "up" | "down" | "left" | "right";
export type SwipeOptions = {
    enabled: boolean;
    /** The directions a swipe may dismiss in. Movement the other way is damped. */
    directions: SwipeDirection[];
    /** How far (px) a swipe must travel to dismiss. `0` or less: half the element's size along the direction. */
    threshold: number;
    /** A release this fast (px/ms) in a dismiss direction dismisses whatever the distance. `0`: off. */
    velocity: number;
    /** A mouse press inside an element matching this selector doesn't start a swipe, so its text can be selected. */
    textSelector: string;
};
export type SwipeState = {
    /** True while a pointer is dragging the element. */
    swiping: boolean;
    /** The direction being swiped, and after a dismissing swipe, the one it left in. */
    direction: SwipeDirection | undefined;
    /** How far the element has been dragged, in px (damped against the dismiss directions). */
    x: number;
    y: number;
    /** The drag along the swipe direction as a fraction of the element's size: 0 to 1. */
    progress: number;
};
export declare function displacement(direction: SwipeDirection, dx: number, dy: number): number;
/**
 * Lets a pointer drag `element` and dismiss it by swiping in one of `options.directions`. Below the threshold
 * the drag snaps back (`x`, `y` and `progress` return to 0); past it, `onDismiss` is called with the direction
 * and the offset is kept, so the element can animate out from where it was let go. The offset resets when the
 * swipe is enabled again.
 */
export declare function createSwipe(element: Accessor<MaybeElement>, options: Accessor<SwipeOptions>, onDismiss: (direction: SwipeDirection) => void): SwipeState;
export {};
