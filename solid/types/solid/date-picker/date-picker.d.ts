// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type FieldContext } from "../field/context.tsx";
import { type DivProps, type ButtonProps, type PartProps, type PlacementProps, type PlainDate } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type DatePickerShared = {
    min: PlainDate | undefined;
    max: PlainDate | undefined;
    isDateUnavailable: ((date: PlainDate) => boolean) | undefined;
    locale: string | string[] | undefined;
    firstDayOfWeek: number | undefined;
    placeholderValue: PlainDate | undefined;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    closeOnSelect: boolean;
    open: boolean;
    popover: PopoverState;
    invalid: boolean;
    labelledBy: string | undefined;
    anchorName: string;
    field: FieldContext | undefined;
    follow: string;
    setLabelledBy: (id: string | undefined) => void;
};
export type DatePickerContext = DatePickerShared & {
    value: PlainDate | undefined;
    incomplete: boolean;
    unavailable: boolean;
    type: (value: PlainDate | undefined) => void;
    select: (value: PlainDate) => void;
    setIncomplete: (incomplete: boolean) => void;
};
export declare const datePicker: import("solid-js").Context<Accessor<DatePickerContext>>;
export type DatePickerRootProps = {
    value?: PlainDate | null;
    defaultValue?: PlainDate;
    onValueChange?: (value: PlainDate | undefined) => void;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    min?: PlainDate;
    max?: PlainDate;
    isDateUnavailable?: (date: PlainDate) => boolean;
    locale?: string | string[];
    firstDayOfWeek?: number;
    placeholderValue?: PlainDate;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    closeOnSelect?: boolean;
    incompleteMessage?: string;
    unavailableMessage?: string;
    children?: JSX.Element;
};
export declare function DatePickerRoot(props: DatePickerRootProps): JSX.Element;
export declare function DatePickerFieldState(props: {
    onIncomplete: (incomplete: boolean) => void;
}): JSX.Element;
export declare function datePickerGroup(p: Accessor<DatePickerShared>, id: Accessor<string>): Accessor<PartProps>;
export declare function DatePickerGroup(props: DivProps): JSX.Element;
export declare function datePickerTrigger(p: Accessor<DatePickerShared>, id: Accessor<string>): Accessor<PartProps>;
export declare function DatePickerTrigger(props: ButtonProps): JSX.Element;
export type DatePickerPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function datePickerPopup(p: Accessor<DatePickerShared>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function DatePickerPopup(props: DatePickerPopupProps): JSX.Element;
export declare function DatePickerMonthFollower(props: {
    follow: string;
}): JSX.Element;
export type DatePickerCalendarProps = {
    numberOfMonths?: number;
    fixedWeeks?: boolean;
    today?: PlainDate;
    timeZone?: string;
    showWeekNumbers?: boolean;
    weekNumberLabel?: string;
} & Omit<DivProps, "defaultValue" | "onChange">;
export declare function DatePickerCalendar(props: DatePickerCalendarProps): JSX.Element;
