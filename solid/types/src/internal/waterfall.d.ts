// Generated from src: change that.

// Generated from waterfall.d.rx by scripts/gen-dts.mjs. Do not edit.
export type WaterfallSpan = import("./impl/waterfall.ts").WaterfallSpan;
export type WaterfallRange = import("./impl/waterfall.ts").WaterfallRange;
export declare function spanOf(item: import("./impl/tree.ts").TreeNode): WaterfallSpan;
export declare function fullRange(spans: WaterfallSpan[]): WaterfallRange;
export declare function positionOf(time: number, range: WaterfallRange): number;
export declare function barOf(span: import("./impl/tree.ts").TreeNode, range: WaterfallRange): import("./impl/waterfall.ts").WaterfallBarPlace;
export declare function stepOf(range: WaterfallRange, most: number): number;
export declare function ticksOf(range: WaterfallRange, origin: number, most: number): number[];
export declare function formatTime(milliseconds: number, step: number | undefined, locale: string | undefined): string;
