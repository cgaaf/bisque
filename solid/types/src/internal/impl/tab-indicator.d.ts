// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type TabRect = {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
};
export type ActivationDirection = "left" | "right" | "up" | "down" | "none";
export type Orientation = "horizontal" | "vertical";
/**
 * Measures the selected tab of `list` whenever `value` (the selected value) changes, and when the list or the
 * tab resizes. Returns its rect (undefined while no tab is selected) and the direction of the last change of
 * selection: `"none"` at first, then `left`/`right` (horizontal) or `up`/`down` (vertical).
 *
 * Both are read from the layout, so they are written after the flush that changed the selection, in a microtask:
 * by then every part has written its `aria-selected`, and it is still before the next paint. Written in the
 * flush itself, everything that reads the selection along with them would run twice for one change, the first
 * time with the old rect (`EFFECT_RELAY_TEAR`).
 */
export declare function createSelectedTab(list: Accessor<MaybeElement>, value: Accessor<string | undefined>, orientation: Accessor<Orientation>): [Accessor<TabRect | undefined>, Accessor<ActivationDirection>];
export {};
