// The scores of a row of stars. `../rating.d.rx` declares how `.rx` may call it.

/** The score a radio's value stands for. "" is no score: no radio has that value. */
export const asScore = (text: string): number | null => (text === "" ? null : Number(text));

export const scoresPerStar = (step: number): number => Math.round(1 / step);

/** The scores that `star` picks, lowest first. Divided last, so that steps of 0.1 give 3.3, not 3.3000000000000003. */
export const scoresOf = (star: number, parts: number): number[] =>
  Array.from({ length: parts }, (_, index) => ((star - 1) * parts + index + 1) / parts);

/** How much of `star` the score covers, from 0 to 1. */
export const fillOf = (star: number, score: number): number => Math.min(1, Math.max(0, score - star + 1));
