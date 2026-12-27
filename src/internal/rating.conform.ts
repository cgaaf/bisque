// Generated from rating.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/rating.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["asScore"], (text: string) => number | null>,
  Conforms<Implementation["scoresPerStar"], (step: number) => number>,
  Conforms<Implementation["scoresOf"], (star: number, parts: number) => number[]>,
  Conforms<Implementation["fillOf"], (star: number, score: number) => number>,
];
