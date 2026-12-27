// Generated from src: change that.

export type Trigger = {
    /** What opens the menu: `@`, `/`, `#`, or more than one character, such as `[[`. */
    char: string;
    /**
     * Where it may be: `word` is at the start of a word, `start` only at the start of the text, `any` anywhere.
     * Default: `word`.
     */
    boundary?: "word" | "start" | "any";
    /** Whether what is searched may have spaces, for full names. Default: false. */
    spaces?: boolean;
    /** The most characters searched for, after which it is text again. Default: 50. */
    maxLength?: number;
};
/** `start` is where the trigger is in the text. */
export type FoundTrigger = {
    char: string;
    query: string;
    start: number;
};
/** The trigger that `text` ends in, with what is typed after it: the one nearest to the end. */
export declare function findTrigger(text: string, triggers: readonly Trigger[]): FoundTrigger | undefined;
