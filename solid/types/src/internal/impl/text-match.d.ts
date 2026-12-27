// Generated from src: change that.

/** Which part of the label matched, as offsets into it: [start, end). */
export type TextRange = [number, number];
export type TextMatch = {
    score: number;
    ranges: TextRange[];
};
/**
 * `fuzzy`: the letters in order, not necessarily together. A function returns whether it matches, or a score where 0
 * is no match. `false`: everything matches, for options a server has filtered.
 */
export type TextFilter = "fuzzy" | "contains" | "startsWith" | false | ((label: string, query: string) => boolean | number);
/** A label folded to lower case without accents, and where each folded character is in the label. */
export type FoldedText = {
    text: string;
    folded: string;
    starts: number[];
    ends: number[];
};
export declare function foldText(text: string): FoldedText;
/** Undefined when the label doesn't match. The higher the score the better: whole text over scattered letters. */
export declare function matchText(label: FoldedText, query: string, filter: TextFilter): TextMatch | undefined;
/** `matchText` for something that also has keywords: one counts for less than the same match in the label. */
export declare function matchLabel(label: FoldedText, keywords: FoldedText[], query: string, filter: TextFilter): TextMatch | undefined;
