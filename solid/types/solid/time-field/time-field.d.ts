// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type SegmentedFieldState } from "../internal/segmented-field.tsx";
import { type DivProps, type SpanProps, type PartProps, type PlainTime, type TimeGranularity, type KeyedSegment } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TimeFieldContext = SegmentedFieldState & {
    value: PlainTime | undefined;
};
export declare const timeField: import("solid-js").Context<Accessor<TimeFieldContext>>;
export type TimeFieldRootProps = {
    value?: PlainTime | null;
    defaultValue?: PlainTime;
    onValueChange?: (value: PlainTime | undefined) => void;
    min?: PlainTime;
    max?: PlainTime;
    locale?: string | string[];
    granularity?: TimeGranularity;
    hourCycle?: 12 | 24;
    placeholderValue?: PlainTime;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    invalid?: boolean;
    describedBy?: string;
    emptyText?: string;
    incompleteMessage?: string;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;
export declare function TimeFieldRoot(props: TimeFieldRootProps): JSX.Element;
export declare function timeFieldRoot(c: Accessor<TimeFieldContext>): Accessor<PartProps>;
export declare function timeFieldInput(c: Accessor<TimeFieldContext>): Accessor<PartProps>;
export declare function TimeFieldInput(props: DivProps): JSX.Element;
export declare function timeFieldSegment(c: Accessor<TimeFieldContext>, segment: Accessor<KeyedSegment>): Accessor<PartProps>;
export type TimeFieldSegmentProps = {
    segment: KeyedSegment;
} & Omit<SpanProps, "children">;
export declare function TimeFieldSegment(props: TimeFieldSegmentProps): JSX.Element;
