// What a question's choices may be, and how they are marked. `../question.d.rx` declares how `.rx` may call it.

export type QuestionRules = { max: number | undefined; exclusive: readonly string[] };
export type QuestionState = { chosen: string[]; ruledOut: string[] };
export type QuestionVerdict = "correct" | "incorrect" | "missed";

/**
 * The state after the controls report `next` as what is checked. An exclusive choice ("None of these") stands alone, and
 * a choice past `max` is refused. What is chosen is no longer ruled out.
 */
export function choose(state: QuestionState, next: readonly string[], rules: QuestionRules): QuestionState {
  const added = next.find((value) => !state.chosen.includes(value));
  const chosen =
    added === undefined
      ? [...next]
      : rules.exclusive.includes(added)
        ? [added]
        : next.filter((value) => !rules.exclusive.includes(value));
  if (added !== undefined && rules.max !== undefined && chosen.length > rules.max) return state;
  return { chosen, ruledOut: state.ruledOut.filter((value) => !chosen.includes(value)) };
}

/** Rules a choice out, or in again. What is ruled out is no longer chosen. */
export function toggleRuledOut(state: QuestionState, value: string): QuestionState {
  if (state.ruledOut.includes(value))
    return { ...state, ruledOut: state.ruledOut.filter((other) => other !== value) };
  return {
    chosen: state.chosen.filter((other) => other !== value),
    ruledOut: [...state.ruledOut, value],
  };
}

/** Whether as many are chosen as may be, so that one more has to wait. An exclusive choice doesn't count. */
export const isFull = (chosen: readonly string[], rules: QuestionRules): boolean =>
  rules.max !== undefined && chosen.filter((value) => !rules.exclusive.includes(value)).length >= rules.max;

/** How a choice is marked against the right ones, and undefined for one that was rightly left alone. */
export function verdictOf(isChosen: boolean, isRight: boolean): QuestionVerdict | undefined {
  if (isChosen) return isRight ? "correct" : "incorrect";
  return isRight ? "missed" : undefined;
}

/** Whether the right choices were chosen and no others, in any order. */
export const matchesAnswer = (chosen: readonly string[], answer: readonly string[]): boolean =>
  chosen.length === answer.length && answer.every((value) => chosen.includes(value));
