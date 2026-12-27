// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DateConstraints, type Locale } from "./date.ts";
type PlainDate = Temporal.PlainDate;
type PlainYearMonth = Temporal.PlainYearMonth;
/** One visible month of a calendar: `offset` is its place from the first (0), `key` its ISO string. */
export type CalendarMonth = {
    value: PlainYearMonth;
    key: string;
    offset: number;
    label: string;
};
/** The `count` months from `first` on (at least one), labelled in `locale`. */
export declare function visibleMonths(first: PlainYearMonth, count: number, locale: Locale): CalendarMonth[];
/** Whether `date` falls in one of the `count` months from `first`. */
export declare function isVisible(date: PlainDate | undefined, first: PlainYearMonth, count: number): boolean;
/**
 * The first month of the page that shows `date`, paging from `first` by `count` months at a time: `first` itself
 * when `date` is already visible. Moving focus past the visible months turns whole pages, as the Previous and
 * Next buttons do, so the months on screen are always ones those buttons would show.
 */
export declare function pageFor(date: PlainDate, first: PlainYearMonth, count: number): PlainYearMonth;
/**
 * The day that is the grid's one Tab stop: `focused` (the day focus was last on) if it is visible and within
 * `[min, max]`; else, in the first visible month that holds one, the selected day, then today; else the first
 * available day of the first visible month (defaultFocusDate's order, across several months).
 */
export declare function tabStopDate(first: PlainYearMonth, count: number, focused: PlainDate | undefined, selected: PlainDate | undefined, todayDate: PlainDate | undefined, constraints: DateConstraints | undefined): PlainDate;
/** Whether `element` is laid out right to left (its computed `direction`, from any `dir` above it). */
export declare function isRtl(element: Element | null | undefined): boolean;
/** A request to focus a day: `key` is the day's ISO string; each new request has a larger `count`. */
export type DayFocusRequest = {
    key: string;
    count: number;
};
/**
 * Focuses the day button `request.key` names inside `root` (`[data-date]`, never a day outside its month, which
 * repeats a day of the next or previous grid) whenever `request.count` grows. The button may not exist yet when
 * the request is written (moving past the visible month renders a new grid), and the root may be in a popover
 * that is about to be shown, so it is looked for after this flush and, failing that, on the next two frames.
 */
export declare function createDayFocus(root: Accessor<HTMLElement | undefined>, request: Accessor<DayFocusRequest>): void;
export {};
