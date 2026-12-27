// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldOptions, type FieldSegment, type SegmentKind, type SegmentValues } from "./date.ts";
type PlainDate = Temporal.PlainDate;
type PlainTime = Temporal.PlainTime;
/** A segment with a key that stays the same while its value changes: its kind, or `literal-<index>` for a literal. */
export type KeyedSegment = FieldSegment & {
    key: string;
};
/**
 * The field's segments for a keyed list. A date has two literals of the same kind (`/` and `/`), so the kind alone
 * can't key the list; a literal is keyed by its position, which doesn't change while the locale doesn't.
 */
export declare function segmentList(values: SegmentValues, options: FieldOptions): KeyedSegment[];
/** The segments the form string `text` (`2026-11-17`, `13:45`) makes; all empty for "" or bad text. */
export declare function segmentsOfText(text: string, options: FieldOptions): SegmentValues;
/** The form string the segments make (`2026-11-17`; `13:45`, or `13:45:00` down to seconds); "" while incomplete. */
export declare function textOfSegments(values: SegmentValues, options: FieldOptions): string;
/**
 * Whether the value `text` names is outside `[min, max]` (an undefined or empty bound is open); false for "" (no
 * value). All three are form strings: dates in a date field, times in a time field.
 */
export declare function isTextOutOfRange(text: string, min: string | undefined, max: string | undefined, options: FieldOptions): boolean;
/** `bound` as the hidden input's `min` or `max` attribute; undefined for none. */
export declare function boundText(bound: PlainDate | PlainTime | undefined, options: FieldOptions): string | undefined;
/** The digits segment `kind` shows (the hour on the clock face), as typed: "" while it is empty or a day period. */
export declare function shownDigits(values: SegmentValues, kind: SegmentKind, options: FieldOptions): string;
/**
 * An edit in progress: the segments typed, the value they make (`key`, "" while incomplete), the value the field
 * had when the edit was made (`base`), and whether the field has shown the edit's value since (`taken`).
 */
export type SegmentDraft = {
    key: string;
    base: string;
    values: SegmentValues;
    taken?: boolean;
};
/**
 * The field's edit in progress, given the value it shows. The edit lasts while the value is the one it made, or
 * still the one it started from: an owner that hasn't taken the change yet (its save is out) or keeps its value
 * while the field is partly filled. A value that becomes anything else ends it, and so does a return to the
 * starting value after the edit's own was shown (an optimistic save that failed, an owner setting the old value
 * again). A writable derived signal, so the edit ends in the flush the value changes in: an effect clearing it
 * would leave a frame showing the new value beside the old edit.
 */
export declare function createDraft(current: Accessor<string>): [Accessor<SegmentDraft | undefined>, (draft: SegmentDraft | undefined) => void];
/** Whether any segment the field shows has a value. */
export declare function hasAnySegment(values: SegmentValues, options: FieldOptions): boolean;
/**
 * The form string of pasted or dropped `text` when it names a whole value (an ISO date `2026-11-17`, a time
 * `13:45` or `13:45:30`), in the field's granularity; undefined otherwise.
 */
export declare function textOfPaste(text: string | null | undefined, options: FieldOptions): string | undefined;
/** The text on the clipboard of a paste event; null when there is none. */
export declare function pastedText(event: ClipboardEvent): string | null;
/**
 * Focuses the segment `step` places from `from` in document order (1 the next, -1 the previous), if there is one.
 * Returns whether focus moved.
 */
export declare function focusSegment(input: HTMLElement | undefined, from: HTMLElement | undefined, step: number): boolean;
/** Focuses the first empty segment, or the last segment when none is empty: where a click on the field leads. */
export declare function focusEntry(input: HTMLElement | undefined): void;
/** Focuses the first segment. */
export declare function focusFirst(input: HTMLElement | undefined): void;
/** Whether `element` lays out right to left. */
export declare function isRightToLeft(element: HTMLElement): boolean;
/** Whether `target` is a segment the person can edit, rather than the field's empty space or a literal. */
export declare function isSegment(target: EventTarget | null): boolean;
/**
 * Puts back the segment's text after an edit the browser made itself. Typing is cancelled in `beforeinput`, but a
 * composition (an IME, some Android keyboards) can't be, and writes into the element.
 */
export declare function restoreText(element: HTMLElement, text: string): void;
/**
 * Keeps `message` as the custom validity of `input` while it is non-empty: how a field that is partly filled in
 * becomes invalid, since a script-set empty value carries no native flag for it. Field's own `validate` message
 * replaces it while it shows; it is installed again when the message changes.
 */
export declare function createIncompleteValidity(input: Accessor<HTMLInputElement | undefined>, message: Accessor<string>): void;
export {};
