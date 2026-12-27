// Generated from src: change that.

import type { TreeNode } from "./tree.ts";
/** A span, in milliseconds, with those it started. A tree's item: see TreeNode. */
export interface WaterfallSpan extends TreeNode {
    start: number;
    duration: number;
    children?: WaterfallSpan[];
}
/** The span that a tree's row is of: the tree gives back the item it was given. */
export declare function spanOf(item: TreeNode): WaterfallSpan;
export type WaterfallRange = [start: number, end: number];
/** From the earliest start to the latest end, of the spans inside others too. */
export declare function fullRange(spans: WaterfallSpan[]): WaterfallRange;
/** Where a time is on the axis, in percent: below 0 or above 100 when it is outside. */
export declare function positionOf(time: number, [start, end]: WaterfallRange): number;
export type WaterfallBarPlace = {
    start: number;
    size: number;
    isOutside: boolean;
};
/** What of a span is on the axis, in percent. Of one outside of it, nothing, at the nearest end. */
export declare function barOf(span: TreeNode, range: WaterfallRange): WaterfallBarPlace;
/** The smallest round step that at most `most` ticks are apart on the axis. */
export declare function stepOf([start, end]: WaterfallRange, most: number): number;
/** At most `most` round times on the axis, counted from `origin`. */
export declare function ticksOf(range: WaterfallRange, origin: number, most: number): number[];
/**
 * A length of time, in the largest unit it has one of: "340 ms", "1.2 sec", "3.5 min". Times that are `step` apart, if
 * given, read differently: a unit in which that takes more than two decimals is too large.
 */
export declare function formatTime(milliseconds: number, step: number | undefined, locale: string | undefined): string;
