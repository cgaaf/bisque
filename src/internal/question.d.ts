// Generated from question.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function choose(state: { chosen: string[]; ruledOut: string[] }, next: string[], rules: { max: number | undefined; exclusive: string[] }): { chosen: string[]; ruledOut: string[] };
export declare function toggleRuledOut(state: { chosen: string[]; ruledOut: string[] }, value: string): { chosen: string[]; ruledOut: string[] };
export declare function isFull(chosen: string[], rules: { max: number | undefined; exclusive: string[] }): boolean;
export declare function verdictOf(isChosen: boolean, isRight: boolean): "correct" | "incorrect" | "missed" | undefined;
export declare function matchesAnswer(chosen: string[], answer: string[]): boolean;
