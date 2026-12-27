// Generated from src: change that.

import { type Locale, type TimeGranularity } from "./date.ts";
import { type Accessor } from "solid-js";
type PlainTime = Temporal.PlainTime;
type MaybeElement = HTMLElement | undefined;
/** A column of the picker's popup. */
export type TimeUnit = "hour" | "minute" | "second" | "dayPeriod";
/** One option of a column or of the interval list: its value as a listbox holds it, its text, and whether it can be chosen. */
export type TimePickerOption = {
    value: string;
    label: string;
    disabled: boolean;
};
export type ColumnSettings = {
    gridColumns?: number;
    locale: Locale;
    hourCycle: 12 | 24 | undefined;
    /** Minutes or seconds between options (minute and second columns). Default: 1. */
    step: number | undefined;
    min: PlainTime | undefined;
    max: PlainTime | undefined;
};
/**
 * The time a picker with no value opens on: now, down to `granularity`, its minutes and seconds rounded to the nearest
 * step (as `columnTarget` rounds), so that a first choice in one column doesn't keep a minute the list doesn't have.
 */
export declare function openingTime(granularity: TimeGranularity | undefined, minuteStep: number | undefined, secondStep: number | undefined): PlainTime;
/** Whether the locale (or the override) counts hours 1–12 with a day period. */
export declare function isTwelveHour(locale: Locale, hourCycle: 12 | 24 | undefined): boolean;
/**
 * The options of one column, for a picker whose time is `basis` (its value, or what it opens on). The hour column of
 * a 12-hour locale lists the hours of `basis`'s day period. An option is disabled when no time it can make is within
 * `[min, max]`: an hour when the whole hour is outside, a minute when the whole minute of `basis`'s hour is.
 */
export declare function columnOptions(unit: TimeUnit, basis: PlainTime, settings: ColumnSettings): TimePickerOption[];
/** The value `time` selects in a column: its hour (0–23), minute, second, or day period ("0" AM, "1" PM). */
export declare function columnValue(time: PlainTime, unit: TimeUnit): string;
/**
 * The option a column opens on when nothing in it is selected: `basis`'s, rounded to the nearest step for minutes
 * and seconds (a time typed off the step, 09:07 with a step of 15, opens the minutes on 00).
 */
export declare function columnTarget(basis: PlainTime, unit: TimeUnit, step: number | undefined): string;
/**
 * The time a choice in a column makes from `basis`: that unit replaced (the day period keeps the hour on the clock
 * face), units finer than `granularity` set to 0, and the result clamped into `[min, max]` so that choosing an hour
 * never lands on a minute that hour doesn't allow. Undefined for a value that isn't a number.
 */
export declare function chooseInColumn(basis: PlainTime, unit: TimeUnit, value: string, granularity: TimeGranularity | undefined, min: PlainTime | undefined, max: PlainTime | undefined): PlainTime | undefined;
/**
 * Whole times every `interval` minutes from midnight (00:00, 00:30 … 23:30), for a one-list picker. The value is the
 * time as a form submits it down to `granularity`, the label the locale's; one outside `[min, max]` is disabled.
 */
export declare function intervalOptions(locale: Locale, interval: number | undefined, granularity: TimeGranularity | undefined, hourCycle: 12 | 24 | undefined, min: PlainTime | undefined, max: PlainTime | undefined): TimePickerOption[];
/** The interval option nearest `basis` (rounding down from 23:45 at 30 minutes, which has no next option today). */
export declare function intervalTarget(basis: PlainTime, interval: number | undefined, granularity: TimeGranularity | undefined): string;
/**
 * Once the popup's columns show what they open on (in the next frame, after the change that opened it has been
 * applied): makes each column's opening option its Tab stop, scrolls it to the middle of the column, and focuses the
 * first column's, unless focus is in the popup already. Focus is moved with `preventScroll`, so the page doesn't jump.
 */
export declare function focusColumns(popup: MaybeElement): void;
/** Handle grid arrows before the listbox's linear roving-focus listener. */
export declare function createTimeGridNavigation(popup: Accessor<MaybeElement>): void;
/**
 * Moves focus from the column holding `from` to the column on its right (`direction` 1) or its left (-1) on screen,
 * in the same popup, onto that column's Tab stop: in a right-to-left popup (its computed `direction`) the next
 * column in the document is the one on the left. Returns false, moving nothing, when there is no column that way.
 */
export declare function focusAdjacentColumn(from: EventTarget | null, direction: number): boolean;
/**
 * Whether `next` (a focus event's `relatedTarget`) is outside both `popup` and `trigger`: focus has left the picker's
 * popup for somewhere else (Tab past the last column, a click elsewhere), not for its own trigger.
 */
export declare function focusLeft(popup: MaybeElement, trigger: MaybeElement, next: EventTarget | null): boolean;
/** The value of the enabled option an event happened on (a click on its text included), or undefined. */
export declare function chosenOption(target: EventTarget | null): string | undefined;
/**
 * Calls `onReset` once the form `element` belongs to (or the one `formId` names) has been reset (not for a cancelled reset), after every control
 * inside has handled the reset itself. A picker's fields are controlled by the picker; each puts the picker's value
 * back into its hidden input on reset (`createFormReset`, ./field.ts, a task after the event), and only then may the
 * picker change that value to its default. Changed earlier, a field's `min`, `max` or `value` binding re-ran over an
 * input the browser had just emptied.
 */
export declare function createLateFormReset(element: Accessor<Element | undefined>, formId: Accessor<string | undefined>, onReset: () => void): void;
/**
 * The validity of a time range's two hidden inputs (src/time-range-picker). Each gets its own message as its custom
 * validity (incomplete, or a start after the end); then the start input, the one a FieldRoot reads, also takes the
 * end's problem (its message, or a native one such as `rangeOverflow`), so the Field is invalid when either side is.
 * `key` changes whenever the inputs' values or constraints do, so the end's native validity is read again.
 */
export declare function createTimeRangeValidity(start: Accessor<HTMLInputElement | undefined>, end: Accessor<HTMLInputElement | undefined>, startMessage: Accessor<string>, endMessage: Accessor<string>, key: Accessor<string>): void;
/**
 * A time range's Field value, `{ start, end }` form strings, or null while either is empty. The same object for the
 * same strings: Field compares a value with the one it started from by identity, so a range put back by a form reset
 * must be the very object the reset gave it, or the Field stays dirty.
 */
export declare function rangeFieldValue(start: string, end: string): {
    start: string;
    end: string;
} | null;
/**
 * Dense interval lists keep only nearby groups of times in the DOM. Each placeholder reserves its
 * group's measured height. Keyboard navigation searches the whole model and materializes its
 * destination before focusing it, including typeahead and Home/End outside the visible groups.
 */
export declare function createTimeOptionWindow(element: Accessor<MaybeElement>, options: Accessor<TimePickerOption[]>, selected: Accessor<string | null>, target: Accessor<string>, disabled: Accessor<boolean>): void;
export {};
