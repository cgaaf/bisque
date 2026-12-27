// Generated from waterfall.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/waterfall.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type WaterfallSpan = import("./impl/waterfall.ts").WaterfallSpan;
export type WaterfallRange = import("./impl/waterfall.ts").WaterfallRange;
export type Checked = [
  Conforms<Implementation["spanOf"], (item: import("./impl/tree.ts").TreeNode) => WaterfallSpan>,
  Conforms<Implementation["fullRange"], (spans: WaterfallSpan[]) => WaterfallRange>,
  Conforms<Implementation["positionOf"], (time: number, range: WaterfallRange) => number>,
  Conforms<Implementation["barOf"], (span: import("./impl/tree.ts").TreeNode, range: WaterfallRange) => import("./impl/waterfall.ts").WaterfallBarPlace>,
  Conforms<Implementation["stepOf"], (range: WaterfallRange, most: number) => number>,
  Conforms<Implementation["ticksOf"], (range: WaterfallRange, origin: number, most: number) => number[]>,
  Conforms<Implementation["formatTime"], (milliseconds: number, step: number | undefined, locale: string | undefined) => string>,
];
