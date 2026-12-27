// Generated from question.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/question.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["choose"], (state: { chosen: string[]; ruledOut: string[] }, next: string[], rules: { max: number | undefined; exclusive: string[] }) => { chosen: string[]; ruledOut: string[] }>,
  Conforms<Implementation["toggleRuledOut"], (state: { chosen: string[]; ruledOut: string[] }, value: string) => { chosen: string[]; ruledOut: string[] }>,
  Conforms<Implementation["isFull"], (chosen: string[], rules: { max: number | undefined; exclusive: string[] }) => boolean>,
  Conforms<Implementation["verdictOf"], (isChosen: boolean, isRight: boolean) => "correct" | "incorrect" | "missed" | undefined>,
  Conforms<Implementation["matchesAnswer"], (chosen: string[], answer: string[]) => boolean>,
];
