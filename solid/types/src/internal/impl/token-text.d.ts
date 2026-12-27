// Generated from src: change that.

/** A piece of the text that is moved and deleted as one. */
export type Token = {
    /** What kind it is, such as `mention` or `file`: letters, digits, `_` and `-`. */
    type: string;
    /** What it stands for in the app. */
    value: string;
    /** What people read. */
    label: string;
};
export declare const formatToken: ({ type, value, label }: Token) => string;
export declare const formatTokens: (content: readonly (string | Token)[]) => string;
/** The plain pieces and the tokens of a text, in order. There are no empty pieces, and no two plain ones in a row. */
export declare function parseTokens(text: string): (string | Token)[];
