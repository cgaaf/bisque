// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type ScrollSnapshot = {
    /** `scrollTop` and `scrollLeft` of the viewport. */
    top: number;
    left: number;
    scrollHeight: number;
    scrollWidth: number;
    clientHeight: number;
    clientWidth: number;
    /** The length of the vertical scrollbar (`offsetHeight`) and its thickness (`offsetWidth`). */
    trackY: number;
    thicknessY: number;
    /** The length of the horizontal scrollbar (`offsetWidth`) and its thickness (`offsetHeight`). */
    trackX: number;
    thicknessX: number;
};
export type ScrollMetrics = ScrollSnapshot & {
    /** True while the viewport scrolls on that axis, and for 500ms after. */
    scrollingX: boolean;
    scrollingY: boolean;
};
/**
 * Follows `viewport`'s scroll position and sizes: re-read on every `scroll` event, when the viewport, its
 * content or a scrollbar resizes, and when one of the elements changes. Returns an object whose fields track.
 */
export declare function createScrollMetrics(viewport: Accessor<MaybeElement>, scrollbarY: Accessor<MaybeElement>, scrollbarX: Accessor<MaybeElement>): ScrollMetrics;
/** Scrolls `element` to `value` px on one axis. The browser clamps it to the scroll range. */
export declare function setScrollPosition(element: MaybeElement, axis: "x" | "y", value: number): void;
/** Routes the pointer's further events to `element` (a dragged thumb). A no-op where unsupported. */
export declare function capturePointer(element: MaybeElement, pointerId: number): void;
export declare function releasePointer(element: MaybeElement, pointerId: number): void;
export {};
