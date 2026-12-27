// Generated from src: change that.

import { type Accessor } from "solid-js";
export type OTPValidationType = "numeric" | "alpha" | "alphanumeric" | "none";
export type OTPEntryReason = "input-change" | "input-paste";
/** The `pattern` of one slot: one character of the validation type. None for `"none"`. */
export declare function otpSlotPattern(type: OTPValidationType): string | undefined;
/** The `pattern` of the hidden input that holds the whole code: `length` characters of the validation type. */
export declare function otpRootPattern(type: OTPValidationType, length: number): string | undefined;
/** The virtual keyboard the validation type calls for: `numeric` for digits, `text` otherwise. */
export declare function otpInputMode(type: OTPValidationType): "numeric" | "text" | undefined;
/**
 * `value` as the field holds it, and whether anything typed or pasted was dropped on the way: whitespace is
 * stripped, characters outside the validation type removed, `normalize` applied (then filtered again), and the
 * result cut to `length` characters.
 */
export declare function normalizeOtpValueWithDetails(value: string | null | undefined, length: number, type: OTPValidationType, normalize: ((value: string) => string) | undefined): {
    value: string;
    rejected: boolean;
};
export declare function normalizeOtpValue(value: string | null | undefined, length: number, type: OTPValidationType, normalize: ((value: string) => string) | undefined): string;
/** Writes `next` over the characters from slot `index` on, keeping the rest, and normalises the result. */
export declare function replaceOtpValue(current: string, index: number, next: string, length: number, type: OTPValidationType, normalize: ((value: string) => string) | undefined): string;
/** `current` without the character in slot `index`; the characters after it move down one slot. */
export declare function removeOtpCharacter(current: string, index: number): string;
/** How many slots `value` fills. */
export declare function otpLength(value: string): number;
/** The character in slot `index`, or "" for an empty slot (or a slot not placed yet, index -1). */
export declare function otpCharAt(value: string, index: number): string;
/**
 * The slots inside `root`, in document order: a slot's index is its place in this list, so slots may sit in groups
 * with separators between them. Read from the DOM, from a MutationObserver, and first in a microtask, outside the
 * flush that rendered them, so nothing reads a half-registered list.
 */
export declare function createSlotOrder(root: Accessor<HTMLElement | undefined>): Accessor<HTMLInputElement[]>;
/** Where `element` is among `slots`, or -1 before the slot list has found it. */
export declare function slotIndex(slots: HTMLInputElement[], element: HTMLInputElement | undefined): number;
/**
 * Keeps the text of `input` equal to `text`, writing it only when `text` (or `revision`) changes and differs from
 * what the input shows. A `value` in the slot's props would be written again whenever they recompute; `revision`
 * re-applies the text after a form reset, which changes the inputs without telling the field.
 */
export declare function createSlotText(input: Accessor<HTMLInputElement | undefined>, text: Accessor<string>, revision: Accessor<number>): void;
/** Puts `text` back in a slot (the browser has already changed it), and selects it when `select`. */
export declare function restoreSlot(input: HTMLInputElement, text: string, select: boolean): void;
/** Selects a slot's text, so the next key replaces it. */
export declare function selectSlot(input: HTMLInputElement): void;
/** Focuses slot `index` (clamped to the slots there are) and selects its text. */
export declare function focusSlot(slots: HTMLInputElement[], index: number): void;
/** Whether the slot's whole text is selected. */
export declare function isFullySelected(input: HTMLInputElement): boolean;
/** Whether `node` is `root` or inside it. */
export declare function containsNode(root: HTMLElement | undefined, node: Node | null): boolean;
/** The plain text a paste carries, or null when the clipboard can't be read. */
export declare function clipboardText(event: ClipboardEvent): string | null;
/** Some Android keyboards report all typing as one long composition, so there it is taken as it comes. */
export declare function isAndroid(): boolean;
export type Composition = {
    /** On `compositionstart`: the slot's text is the IME's until the composition ends (not on Android). */
    start: () => void;
    /** On `compositionend`: whether a composition was in progress, which then ends. */
    end: () => boolean;
    /** Whether a composition is in progress. */
    active: () => boolean;
};
/**
 * Whether an IME composition is in progress in a slot. Plain state, not a signal: the composition's events can
 * arrive with no flush between them (Playwright's fill in Firefox sends `compositionstart` and `compositionend`
 * back to back), and each must see what the one before it did.
 */
export declare function createComposition(): Composition;
/** Whether the slot is laid out right to left (the CSS `direction`, which `dir` sets), so the arrow keys swap. */
export declare function isRtl(element: HTMLElement): boolean;
/**
 * Submits the form the code belongs to, as pressing its submit button would (`requestSubmit`, so validation and
 * `submit` handlers run): the form named by `formId`, else the hidden input's, else the first slot's.
 */
export declare function submitOwnForm(hidden: HTMLInputElement | undefined, slots: HTMLInputElement[], formId: string | undefined): void;
export type OTPCompletion = {
    /** The consumer's `onValueComplete`. */
    onComplete: ((value: string, details: {
        reason: OTPEntryReason;
    }) => void) | undefined;
    /** Submit the form once complete. */
    autoSubmit: boolean;
    hidden: HTMLInputElement | undefined;
    /** The `form` attribute's id. */
    form: string | undefined;
};
export type OTPWatch = {
    /** Focus slot `index` once the value is `value`; forgotten if the value becomes anything else. */
    queueFocus: (index: number, value: string) => void;
    /** Report completion once the value is `value`; forgotten if the value becomes anything else. */
    queueComplete: (value: string, reason: OTPEntryReason) => void;
    clearComplete: () => void;
    /** Report completion now: a whole code pasted over an equal one, which changes nothing. */
    completeNow: (value: string, reason: OTPEntryReason) => void;
};
/**
 * What follows a change of the value, once it has reached the slots: focus moves to the slot the edit asked for, and
 * completion is reported (`onComplete`, then the form submitted with `autoSubmit`). Both are asked for when the
 * change is made and done only if the value really became what was asked (an owner of a controlled value may take
 * it later, or never). A value that shrinks under a focused slot (an owner clearing it) moves focus back to the first
 * empty slot, so typing and Backspace keep working.
 *
 * Done in a microtask after the change's flush, when every slot and the hidden input show the new value: selecting a
 * slot before its text is written would leave the caret, not a selection, and a submit would send the old code.
 * The consumer's handler is called from here, outside any change of the field's, as an event handler would be.
 */
export declare function createOTPWatch(value: Accessor<string>, slots: Accessor<HTMLInputElement[]>, completion: Accessor<OTPCompletion>): OTPWatch;
/**
 * The id of the native `<label>` of the first slot (a wrapping label, or one whose `for` names it), giving the
 * label `id` if it has none, so the other slots can be labelled by it too. Undefined while `enabled` is false (the
 * group already has a label) or the slot has no label. Read in a microtask, after the slots are in the document.
 */
export declare function createLabelFallback(slot: Accessor<HTMLInputElement | undefined>, enabled: Accessor<boolean>, id: string): Accessor<string | undefined>;
/** The ids in `a` and `b`, once each, space-separated; undefined when there are none. */
export declare function joinIds(a: string | undefined, b: string | undefined): string | undefined;
