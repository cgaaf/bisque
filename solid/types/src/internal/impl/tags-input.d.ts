// Generated from src: change that.

/** Why an entry was refused. */
export type TagsInputInvalidReason = "duplicate" | "max" | "invalid";
export type TagsInputInvalidDetails = {
    value: string;
    reason: TagsInputInvalidReason;
};
export type TagsInputRules = {
    allowDuplicates: boolean;
    max: number | undefined;
    validate: ((value: string) => boolean) | undefined;
};
export type TagsInputPlan = {
    next: string[];
    refused: TagsInputInvalidDetails[];
};
/**
 * Typed text split at `delimiter`: every part followed by a delimiter is a finished entry (trimmed, empty ones
 * dropped); what follows the last delimiter is still being typed. With no delimiter nothing is finished.
 */
export declare function splitTyped(text: string, delimiter: string | null | undefined): {
    entries: string[];
    rest: string;
};
/** Pasted text as entries: split at `delimiter` and at line breaks, trimmed, empty ones dropped. */
export declare function splitPasted(text: string, delimiter: string | null | undefined): string[];
/**
 * Adds `entries` to `current` in order, each checked against what is accepted so far: a duplicate (unless
 * `allowDuplicates`), one past `max`, then one `validate` rejects, is refused with that reason.
 */
export declare function planEntries(entries: string[], current: string[], rules: TagsInputRules): TagsInputPlan;
/** What the input shows after entries were submitted: the refused ones (to correct), then what is still typed. */
export declare function leftoverText(refused: TagsInputInvalidDetails[], rest: string, delimiter: string | null | undefined): string;
/** `list` without the entry at `index`. */
export declare function withoutIndex(list: string[], index: number): string[];
/** Whether the input's caret is at its very start, with nothing selected. */
export declare function caretAtStart(input: HTMLInputElement | undefined): boolean;
/** The input's text with `pasted` put in place of its selection, as the paste would have left it. */
export declare function textWithPaste(input: HTMLInputElement, pasted: string): string;
/** The plain text a paste carries. */
export declare function pastedText(event: ClipboardEvent): string;
