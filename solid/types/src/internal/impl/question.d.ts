// Generated from src: change that.

export type QuestionRules = {
    max: number | undefined;
    exclusive: readonly string[];
};
export type QuestionState = {
    chosen: string[];
    ruledOut: string[];
};
export type QuestionVerdict = "correct" | "incorrect" | "missed";
/**
 * The state after the controls report `next` as what is checked. An exclusive choice ("None of these") stands alone, and
 * a choice past `max` is refused. What is chosen is no longer ruled out.
 */
export declare function choose(state: QuestionState, next: readonly string[], rules: QuestionRules): QuestionState;
/** Rules a choice out, or in again. What is ruled out is no longer chosen. */
export declare function toggleRuledOut(state: QuestionState, value: string): QuestionState;
/** Whether as many are chosen as may be, so that one more has to wait. An exclusive choice doesn't count. */
export declare const isFull: (chosen: readonly string[], rules: QuestionRules) => boolean;
/** How a choice is marked against the right ones, and undefined for one that was rightly left alone. */
export declare function verdictOf(isChosen: boolean, isRight: boolean): QuestionVerdict | undefined;
/** Whether the right choices were chosen and no others, in any order. */
export declare const matchesAnswer: (chosen: readonly string[], answer: readonly string[]) => boolean;
