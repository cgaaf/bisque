// Generated from src: change that.

type PlainDate = Temporal.PlainDate;
type PlainTime = Temporal.PlainTime;
type PlainYearMonth = Temporal.PlainYearMonth;
export type Locale = string | string[] | undefined;
/** An ordered, inclusive range of days: `start` is never after `end`. */
export type DateRange = {
    start: PlainDate;
    end: PlainDate;
};
/** What makes a day unavailable: before `min`, after `max`, or `isDisabled` says so. */
export type DateConstraints = {
    min?: PlainDate | undefined;
    max?: PlainDate | undefined;
    isDisabled?: ((date: PlainDate) => boolean) | undefined;
};
/** One cell of a month grid. `key` is the day's ISO string, stable across recomputation. */
export type CalendarDay = {
    date: PlainDate;
    key: string;
    outsideMonth: boolean;
    dayOfWeek: number;
};
/** One row of a month grid. `weekNumber` is the ISO week of the row's Thursday (the ISO week most of it is in). */
export type CalendarWeek = {
    key: string;
    weekNumber: number;
    days: CalendarDay[];
};
export type MonthGridOptions = {
    locale?: Locale;
    /** 1 (Monday) to 7 (Sunday), as `dayOfWeek` and `Intl.Locale#getWeekInfo` count. Default: the locale's. */
    firstDayOfWeek?: number | undefined;
    /** Always six rows (so the grid's height doesn't change from month to month). */
    fixedWeeks?: boolean | undefined;
};
export type WeekdayName = {
    dayOfWeek: number;
    label: string;
    name: string;
};
/** An entry of a month or year select. `value` is the visible month it moves to. */
export type CalendarOption = {
    value: PlainYearMonth;
    key: string;
    label: string;
    disabled: boolean;
};
export type WeekInfo = {
    firstDay: number;
    weekend: number[];
};
export type DateMove = "next-day" | "previous-day" | "next-week" | "previous-week" | "next-month" | "previous-month" | "next-year" | "previous-year" | "start-of-week" | "end-of-week";
export type MoveOptions = DateConstraints & {
    locale?: Locale;
    firstDayOfWeek?: number | undefined;
};
export type TimeGranularity = "hour" | "minute" | "second";
export type HourCycle = "h11" | "h12" | "h23";
export type SegmentKind = "year" | "month" | "day" | "hour" | "minute" | "second" | "dayPeriod";
/**
 * What a segmented field holds while it is edited: a number or undefined per segment. `month` is the ordinal
 * month in the field's calendar; `hour` is always 0–23 (in a 12-hour field it is read with `dayPeriod`, 0 for AM
 * and 1 for PM, and an hour typed before the period is chosen counts as AM).
 */
export type SegmentValues = {
    year?: number | undefined;
    month?: number | undefined;
    day?: number | undefined;
    hour?: number | undefined;
    minute?: number | undefined;
    second?: number | undefined;
    dayPeriod?: number | undefined;
};
export type FieldOptions = {
    type: "date" | "time";
    locale?: Locale;
    /** Date fields: the calendar the segments count in. Default "iso8601". */
    calendar?: string | undefined;
    /** Time fields: the smallest segment. Default "minute". */
    granularity?: TimeGranularity | undefined;
    /** Time fields: 12 or 24 overrides the locale's hour cycle. */
    hourCycle?: 12 | 24 | undefined;
    /** What an empty segment becomes when stepped. Default: today (date fields), midnight (time fields). */
    placeholderValue?: PlainDate | PlainTime | undefined;
};
/**
 * One segment of a field, or a literal between segments. `value`, `min` and `max` are what the segment shows
 * (the hour as 1–12 in a 12-hour field), for `aria-valuenow`/`-min`/`-max`. `text` is the value as shown, or
 * `placeholder` while empty. `valueText` is for `aria-valuetext`; undefined while empty (supply "Empty" in the
 * app's language). `label` is the segment's name in the locale ("year", "Jahr") for `aria-label`.
 */
export type FieldSegment = {
    kind: SegmentKind | "literal";
    text: string;
    value: number | undefined;
    min: number;
    max: number;
    placeholder: string;
    editable: boolean;
    label: string;
    valueText: string | undefined;
};
/** The result of a key typed into a segment: the new values, the digits typed so far, and whether to move on. */
export type SegmentEntry = {
    values: SegmentValues;
    buffer: string;
    advance: boolean;
};
export type TimeOption = {
    value: number;
    label: string;
};
/** Whether `a` and `b` are the same day, in any calendars; true when both are undefined, false when one is. */
export declare function isSameDay(a: PlainDate | undefined, b: PlainDate | undefined): boolean;
/** Whether `a` and `b` fall in the same month of `a`'s calendar; true when both are undefined, false when one is. */
export declare function isSameMonth(a: PlainDate | PlainYearMonth | undefined, b: PlainDate | PlainYearMonth | undefined): boolean;
/** Whether `a` and `b` are the same time of day; true when both are undefined, false when one is. */
export declare function isSameTime(a: PlainTime | undefined, b: PlainTime | undefined): boolean;
/** Negative, zero or positive as `a` is before, the same day as, or after `b`; undefined sorts first. */
export declare function compareDates(a: PlainDate | undefined, b: PlainDate | undefined): number;
/** Negative, zero or positive as `a`'s month starts before, with or after `b`'s; undefined sorts first. */
export declare function compareMonths(a: PlainDate | PlainYearMonth | undefined, b: PlainDate | PlainYearMonth | undefined): number;
/** Negative, zero or positive as `a` is earlier than, equal to or later than `b`; undefined sorts first. */
export declare function compareTimes(a: PlainTime | undefined, b: PlainTime | undefined): number;
/** The earlier of `a` and `b`; an undefined one is ignored, undefined when both are. */
export declare function minDate(a: PlainDate | undefined, b: PlainDate | undefined): PlainDate | undefined;
/** The later of `a` and `b`; an undefined one is ignored, undefined when both are. */
export declare function maxDate(a: PlainDate | undefined, b: PlainDate | undefined): PlainDate | undefined;
/** `date` moved into `[min, max]` (an undefined bound is open); undefined for no date. */
export declare function clampDate(date: PlainDate | undefined, min: PlainDate | undefined, max: PlainDate | undefined): PlainDate | undefined;
/** `time` moved into `[min, max]` (an undefined bound is open); undefined for no time. */
export declare function clampTime(time: PlainTime | undefined, min: PlainTime | undefined, max: PlainTime | undefined): PlainTime | undefined;
/** Whether `date` is within `[min, max]` (an undefined bound is open); false for no date. */
export declare function isDateInRange(date: PlainDate | undefined, min: PlainDate | undefined, max: PlainDate | undefined): boolean;
/** Whether `time` is within `[min, max]` (an undefined bound is open); false for no time. */
export declare function isTimeInRange(time: PlainTime | undefined, min: PlainTime | undefined, max: PlainTime | undefined): boolean;
/** Whether any day of `month` is within `[min, max]` (an undefined bound is open). */
export declare function isMonthInRange(month: PlainYearMonth | PlainDate, min: PlainDate | undefined, max: PlainDate | undefined): boolean;
/** Whether `date` is unavailable under `constraints`: outside `[min, max]` or `isDisabled`; false for no date. */
export declare function isDateDisabled(date: PlainDate | undefined, constraints: DateConstraints | undefined): boolean;
/** Today in `timeZone` (default: the system's), in `calendar` (default ISO). Read once: it doesn't tick at midnight. */
export declare function today(timeZone: string | undefined, calendar: string | undefined): PlainDate;
/** The time now in `timeZone` (default: the system's), truncated to `granularity` (default "second"). */
export declare function now(timeZone: string | undefined, granularity: TimeGranularity | undefined): PlainTime;
/**
 * The locale's first day of the week (1 = Monday … 7 = Sunday) and weekend days, from `Intl.Locale#getWeekInfo`
 * (or the older `weekInfo` getter); Monday and Saturday–Sunday where neither exists or the locale is invalid.
 */
export declare function weekInfo(locale: Locale): WeekInfo;
/** Whether `date` falls on a weekend day in `locale`. */
export declare function isWeekend(date: PlainDate, locale: Locale): boolean;
/**
 * The weeks of `month` as rows of days, in `month`'s calendar, each row starting on the first day of the week.
 * Days before and after the month that fill its first and last rows have `outsideMonth`.
 */
export declare function monthGrid(month: PlainYearMonth, options: MonthGridOptions | undefined): CalendarWeek[];
/** The ISO week number of `date` (1–53), whatever its calendar. */
export declare function isoWeekNumber(date: PlainDate): number;
/**
 * The names of the days of the week in `locale`, in grid order from `firstDayOfWeek` (default the locale's).
 * `label` has the given width; `name` is always long (for an `<abbr title>` or `aria-label`).
 */
export declare function weekdayNames(locale: Locale, width: "narrow" | "short" | "long", firstDayOfWeek: number | undefined): WeekdayName[];
/** `month` as a heading, "November 2026", in its own calendar. */
export declare function formatMonth(month: PlainYearMonth | PlainDate, locale: Locale): string;
/** The full accessible name of a day, "Tuesday, November 17, 2026", in its own calendar. */
export declare function formatDayLabel(date: PlainDate, locale: Locale): string;
/** The day of the month as a grid cell shows it, "17", in the locale's digits and the date's calendar. */
export declare function formatDayNumber(date: PlainDate, locale: Locale): string;
/** The week uses the same numbering system as the calendar's day labels. */
export declare function formatWeekNumber(week: number, locale: Locale): string;
/** `date` for display, with `Intl`'s `dateStyle` (default "medium"); "" for no date. */
export declare function formatDate(date: PlainDate | undefined, locale: Locale, style: "full" | "long" | "medium" | "short" | undefined): string;
/** `time` for display down to `granularity` (default "minute"), in the hour cycle given or the locale's; "" for none. */
export declare function formatTime(time: PlainTime | undefined, locale: Locale, granularity: TimeGranularity | undefined, hourCycle: 12 | 24 | undefined): string;
/**
 * The months of `visible`'s year (as many as its calendar has), for a month select. A month with no day in
 * `[min, max]` is `disabled`.
 */
export declare function monthOptions(visible: PlainYearMonth, locale: Locale, min: PlainDate | undefined, max: PlainDate | undefined): CalendarOption[];
/**
 * Years for a year select, in `visible`'s calendar: from `min`'s year to `max`'s, ten years either side of
 * `visible` where a bound is missing, and always including `visible`'s. Each keeps `visible`'s month (constrained
 * where that year lacks it). A year with no day in `[min, max]` is `disabled`.
 */
export declare function yearOptions(visible: PlainYearMonth, locale: Locale, min: PlainDate | undefined, max: PlainDate | undefined): CalendarOption[];
/**
 * The move a key makes in a calendar grid, as the WAI-ARIA date picker pattern defines it (arrows, Home, End,
 * PageUp/PageDown, Shift+PageUp/PageDown for a year); arrows swap sides when `rtl`. Undefined for other keys.
 */
export declare function dateMoveForKey(key: string, shiftKey: boolean, rtl: boolean): DateMove | undefined;
/**
 * Where focus goes from `date` after `move`: clamped into `[min, max]`, and past days `isDisabled` refuses, looking
 * on in the move's direction (towards `date` for start/end of week). A move cut short by a bound whose day is unavailable
 * looks back from the bound. `date` itself when there is nowhere to go.
 */
export declare function moveDate(date: PlainDate, move: DateMove, options: MoveOptions | undefined): PlainDate;
/**
 * The day of `month` that takes focus when the grid is entered: `selected` if it is in `month` and available,
 * else `today` on the same terms, else the first available day of the month, else the month's first day.
 */
export declare function defaultFocusDate(month: PlainYearMonth, selected: PlainDate | undefined, todayDate: PlainDate | undefined, constraints: DateConstraints | undefined): PlainDate;
/** `a` and `b` as a range in order; undefined unless both are given. */
export declare function normalizeRange(a: PlainDate | undefined, b: PlainDate | undefined): DateRange | undefined;
/** Whether `date` is within `range`, ends included; false for no date or no range. */
export declare function isInRange(date: PlainDate | undefined, range: DateRange | undefined): boolean;
/** Whether `date` is the first day of `range`; false for no date or no range. */
export declare function isRangeStart(date: PlainDate | undefined, range: DateRange | undefined): boolean;
/** Whether `date` is the last day of `range`; false for no date or no range. */
export declare function isRangeEnd(date: PlainDate | undefined, range: DateRange | undefined): boolean;
/**
 * The range to highlight: while a selection is under way (`anchor`, the first day picked), from `anchor` to the
 * day hovered or focused (`anchor` alone when there is none); otherwise `range`, which may be undefined.
 */
export declare function previewRange(anchor: PlainDate | undefined, hovered: PlainDate | undefined, range: DateRange | undefined): DateRange | undefined;
/** Whether any day of `range` is unavailable under `constraints`; false for no range. */
export declare function rangeHasDisabledDate(range: DateRange | undefined, constraints: DateConstraints | undefined): boolean;
/** The day `text` names (an ISO string, `2026-11-17`), in `calendar` if given; undefined for empty or bad text. */
export declare function parseDate(text: string | null | undefined, calendar: string | undefined): PlainDate | undefined;
/** The time `text` names (`13:45`, `13:45:00`); undefined for empty or bad text. */
export declare function parseTime(text: string | null | undefined): PlainTime | undefined;
/** The month `text` names (`2026-11`, or a date in it); undefined for empty or bad text. */
export declare function parseYearMonth(text: string | null | undefined): PlainYearMonth | undefined;
/** `date` as a form submits it, `2026-11-17` (converted to ISO from any calendar); "" for no date. */
export declare function dateToString(date: PlainDate | undefined): string;
/** `time` as a form submits it, down to `granularity` (default "second": `13:45:00`); "" for no time. */
export declare function timeToString(time: PlainTime | undefined, granularity: TimeGranularity | undefined): string;
/** The hour cycle a time field uses: `override` 24 gives "h23"; 12 or none, the locale's (h11 or h12 when 12). */
export declare function hourCycleOf(locale: Locale, override: 12 | 24 | undefined): HourCycle;
/**
 * The hours a time picker lists, labelled in the locale's hour cycle (or `hourCycle`'s). In 24-hour time, 0–23;
 * in 12-hour time, the twelve hours of `dayPeriod` (0 = AM, the default; 1 = PM), labelled 12, 1 … 11 (or 0 … 11
 * for h11). `value` is always the 0–23 hour.
 */
export declare function hourOptions(locale: Locale, hourCycle: 12 | 24 | undefined, dayPeriod: number | undefined): TimeOption[];
/** The minutes a time picker lists, every `step` minutes (default 1) from 0, two digits in the locale's numerals. */
export declare function minuteOptions(locale: Locale, step: number | undefined): TimeOption[];
/** The seconds a time picker lists, every `step` seconds (default 1) from 0, two digits in the locale's numerals. */
export declare function secondOptions(locale: Locale, step: number | undefined): TimeOption[];
/** AM and PM in the locale ("오전", "오후" in Korean): values 0 and 1. */
export declare function dayPeriodOptions(locale: Locale): TimeOption[];
/** `time` moved into `dayPeriod` (0 = AM, 1 = PM), keeping its hour on the clock face; undefined for no time. */
export declare function withDayPeriod(time: PlainTime | undefined, dayPeriod: number): PlainTime | undefined;
/**
 * The field's segments and the literals between them, in the locale's order (from `formatToParts`). A time
 * field has hour, minute and second down to `granularity`, and a day period in 12-hour time.
 */
export declare function fieldSegments(values: SegmentValues, options: FieldOptions): FieldSegment[];
/**
 * `values` with segment `kind` stepped by `delta` (±1 for the arrows, more for PageUp/PageDown), wrapping within
 * the segment (the year clamps to 1–9999; a 12-hour hour keeps its day period). An empty segment takes the
 * placeholder value's instead. The day is kept within the month when the year or month changes.
 */
export declare function incrementSegment(values: SegmentValues, kind: SegmentKind, delta: number, options: FieldOptions): SegmentValues;
/** `values` with segment `kind` set to the shown value `value` (the hour as on the clock face), the day kept within the month. */
export declare function setSegment(values: SegmentValues, kind: SegmentKind, value: number | undefined, options: FieldOptions): SegmentValues;
/** `values` with segment `kind` emptied. */
export declare function clearSegment(values: SegmentValues, kind: SegmentKind): SegmentValues;
/** `values` with the last digit of segment `kind` removed (Backspace); the segment empties from one digit, or for the day period. */
export declare function backspaceSegment(values: SegmentValues, kind: SegmentKind, options: FieldOptions): SegmentValues;
/**
 * The result of typing `key` into segment `kind`, given the digits already typed into it since it took focus
 * (`buffer`, "" at first). Digits (ASCII or the locale's) build the number; one that would pass the maximum starts
 * over from this digit. `advance` says to move to the next segment: the number can take no more digits. For the
 * day period, the first letter of AM or PM (or a/p) sets it and advances. Any other key leaves `values` alone.
 */
export declare function typeIntoSegment(values: SegmentValues, kind: SegmentKind, buffer: string, key: string, options: FieldOptions): SegmentEntry;
/** The segments of `date` in the field's calendar; all empty for no date. */
export declare function dateToSegments(date: PlainDate | undefined, calendar: string | undefined): SegmentValues;
/** The segments of `time` (hour 0–23, with its day period); all empty for no time. */
export declare function timeToSegments(time: PlainTime | undefined): SegmentValues;
/** The date the segments make, in the field's calendar; undefined while any is empty or the day doesn't exist. */
export declare function segmentsToDate(values: SegmentValues, options: FieldOptions): PlainDate | undefined;
/**
 * The time the segments make; undefined while a segment the field shows is empty (the day period too, in
 * 12-hour time). Segments finer than `granularity` count as 0.
 */
export declare function segmentsToTime(values: SegmentValues, options: FieldOptions): PlainTime | undefined;
export {};
