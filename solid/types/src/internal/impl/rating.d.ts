// Generated from src: change that.

/** The score a radio's value stands for. "" is no score: no radio has that value. */
export declare const asScore: (text: string) => number | null;
export declare const scoresPerStar: (step: number) => number;
/** The scores that `star` picks, lowest first. Divided last, so that steps of 0.1 give 3.3, not 3.3000000000000003. */
export declare const scoresOf: (star: number, parts: number) => number[];
/** How much of `star` the score covers, from 0 to 1. */
export declare const fillOf: (star: number, score: number) => number;
