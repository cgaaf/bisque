// Generated from src: change that.

import { type Accessor } from "solid-js";
/** `text`, once it hasn't changed for `delay` ms. */
export declare function createDebounced(text: Accessor<string>, delay: Accessor<number>): Accessor<string>;
/**
 * Calls `onEnter` when `element` is in view, or less than a screen of its scroller away, while `enabled`. Enabled
 * again, it looks again: a page that didn't fill the list is followed by the next one.
 */
export declare function createInView(element: Accessor<HTMLElement | undefined>, enabled: Accessor<boolean>, onEnter: () => void): void;
