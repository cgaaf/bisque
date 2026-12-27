// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ButtonProps, type SpanProps, type TableProps, type TableSectionProps, type TableHeaderCellProps, type TableCellProps, type SelectElementProps, type PartProps, type PlainDate, type PlainYearMonth, type DateRange, type CalendarDay, type CalendarWeek, type WeekdayName } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type CalendarMonth = import("../../src/internal/impl/calendar.ts").CalendarMonth;
export type CalendarLocale = string | string[] | undefined;
export type CalendarMode = "single" | "range";
export type CalendarContext = {
    mode: CalendarMode;
    locale: CalendarLocale;
    months: CalendarMonth[];
    month: PlainYearMonth;
    weekdays: WeekdayName[];
    firstDayOfWeek: number | undefined;
    fixedWeeks: boolean;
    showWeekNumbers: boolean;
    weekNumberLabel: string;
    min: PlainDate | undefined;
    max: PlainDate | undefined;
    isDateUnavailable: ((date: PlainDate) => boolean) | undefined;
    disabled: boolean;
    readOnly: boolean;
    today: PlainDate;
    value: PlainDate | undefined;
    range: DateRange | undefined;
    highlighted: DateRange | undefined;
    pending: boolean;
    focusKey: string;
    canGoPrevious: boolean;
    canGoNext: boolean;
    selectDate: (date: PlainDate) => void;
    focusDate: (date: PlainDate) => void;
    focusGrid: () => void;
    setFocused: (date: PlainDate) => void;
    hoverDate: (date: PlainDate) => void;
    keyDown: (event: KeyboardEvent & {
        currentTarget: HTMLElement;
    }, date: PlainDate) => void;
    setMonth: (month: PlainYearMonth) => void;
    turnPage: (delta: number) => void;
    cancelRange: () => void;
};
export declare const calendar: import("solid-js").Context<Accessor<CalendarContext>>;
export type CalendarSharedProps = {
    month?: PlainYearMonth;
    defaultMonth?: PlainYearMonth;
    onMonthChange?: (month: PlainYearMonth) => void;
    min?: PlainDate;
    max?: PlainDate;
    isDateUnavailable?: (date: PlainDate) => boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    locale?: string | string[];
    firstDayOfWeek?: number;
    fixedWeeks?: boolean;
    numberOfMonths?: number;
    timeZone?: string;
    today?: PlainDate;
    autoFocus?: boolean;
    showWeekNumbers?: boolean;
    weekNumberLabel?: string;
    children?: JSX.Element;
} & Omit<DivProps, "defaultValue" | "onChange" | "children">;
export type CalendarRootProps = CalendarSharedProps & {
    value?: PlainDate | null;
    defaultValue?: PlainDate;
    onValueChange?: (value: PlainDate) => void;
    onSelectionComplete?: (value: PlainDate) => void;
    name?: string;
};
export type RangeCalendarRootProps = CalendarSharedProps & {
    value?: DateRange | null;
    defaultValue?: DateRange;
    onValueChange?: (value: DateRange) => void;
    onSelectionComplete?: (value: DateRange) => void;
    allowsNonContiguousRanges?: boolean;
    name?: string;
    startName?: string;
    endName?: string;
};
export declare function CalendarRoot(props: CalendarRootProps): JSX.Element;
export declare function RangeCalendarRoot(props: RangeCalendarRootProps): JSX.Element;
export type CalendarMonthLabelOptions = {
    offset?: number;
};
export declare function calendarMonthLabel(c: Accessor<CalendarContext>, o: Accessor<CalendarMonthLabelOptions>): Accessor<PartProps>;
export type CalendarMonthLabelProps = {
    offset?: number;
} & SpanProps;
export declare function CalendarMonthLabel(props: CalendarMonthLabelProps): JSX.Element;
export declare function calendarPreviousMonth(c: Accessor<CalendarContext>): Accessor<PartProps>;
export declare function calendarNextMonth(c: Accessor<CalendarContext>): Accessor<PartProps>;
export declare function CalendarPreviousMonth(props: ButtonProps): JSX.Element;
export declare function CalendarNextMonth(props: ButtonProps): JSX.Element;
export declare function calendarMonthSelect(c: Accessor<CalendarContext>): Accessor<PartProps>;
export declare function calendarYearSelect(c: Accessor<CalendarContext>): Accessor<PartProps>;
export declare function CalendarMonthSelect(props: SelectElementProps): JSX.Element;
export declare function CalendarYearSelect(props: SelectElementProps): JSX.Element;
export type CalendarGridContext = {
    month: PlainYearMonth;
    offset: number;
    weeks: CalendarWeek[];
};
export declare const calendarGridState: import("solid-js").Context<Accessor<CalendarGridContext>>;
export type CalendarGridOptions = {
    offset?: number;
};
export declare function calendarGrid(c: Accessor<CalendarContext>, o: Accessor<CalendarGridOptions>): Accessor<PartProps>;
export type CalendarGridProps = {
    offset?: number;
} & TableProps;
export declare function CalendarGrid(props: CalendarGridProps): JSX.Element;
export type CalendarGridHeaderProps = {
    format?: "narrow" | "short" | "long";
} & TableSectionProps;
export declare function CalendarGridHeader(props: CalendarGridHeaderProps): JSX.Element;
export declare function calendarGridHeaderCell(weekday: Accessor<WeekdayName>): Accessor<PartProps>;
export type CalendarGridHeaderCellProps = {
    weekday: WeekdayName;
} & TableHeaderCellProps;
export declare function CalendarGridHeaderCell(props: CalendarGridHeaderCellProps): JSX.Element;
export declare function CalendarGridBody(props: TableSectionProps): JSX.Element;
export declare function calendarWeekNumber(c: Accessor<CalendarContext>, week: Accessor<CalendarWeek>): Accessor<PartProps>;
export type CalendarWeekNumberProps = {
    week: CalendarWeek;
} & TableHeaderCellProps;
export declare function CalendarWeekNumber(props: CalendarWeekNumberProps): JSX.Element;
export type CalendarDayState = {
    date: PlainDate;
    key: string;
    label: string;
    selected: boolean;
    today: boolean;
    outsideMonth: boolean;
    unavailable: boolean;
    disabled: boolean;
    weekend: boolean;
    rangeStart: boolean;
    rangeEnd: boolean;
    rangeMiddle: boolean;
    preview: boolean;
    tabStop: boolean;
};
export declare const calendarCell: import("solid-js").Context<Accessor<CalendarDayState>>;
export declare function calendarDayState(c: Accessor<CalendarContext>, day: Accessor<CalendarDay>): Accessor<CalendarDayState>;
export declare function calendarDayCell(s: Accessor<CalendarDayState>): Accessor<PartProps>;
export type CalendarDayCellProps = {
    day: CalendarDay;
} & TableCellProps;
export declare function CalendarDayCell(props: CalendarDayCellProps): JSX.Element;
export declare function calendarDay(c: Accessor<CalendarContext>, s: Accessor<CalendarDayState>): Accessor<PartProps>;
export declare function CalendarDay(props: ButtonProps): JSX.Element;
