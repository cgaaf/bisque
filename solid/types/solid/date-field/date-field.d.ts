// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type SegmentedFieldState } from "../internal/segmented-field.tsx";
import { type DivProps, type SpanProps, type PartProps, type PlainDate, type KeyedSegment } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type DateFieldContext = SegmentedFieldState & {
    value: PlainDate | undefined;
};
export declare const dateField: import("solid-js").Context<Accessor<DateFieldContext>>;
export type DateFieldRootProps = {
    value?: PlainDate | null;
    defaultValue?: PlainDate;
    onValueChange?: (value: PlainDate | undefined) => void;
    min?: PlainDate;
    max?: PlainDate;
    locale?: string | string[];
    placeholderValue?: PlainDate;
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
export declare function DateFieldRoot(props: DateFieldRootProps): JSX.Element;
export declare function dateFieldRoot(c: Accessor<DateFieldContext>): Accessor<PartProps>;
export declare function dateFieldInput(c: Accessor<DateFieldContext>): Accessor<PartProps>;
export declare function DateFieldInput(props: DivProps): JSX.Element;
export declare function dateFieldSegment(c: Accessor<DateFieldContext>, segment: Accessor<KeyedSegment>): Accessor<PartProps>;
export type DateFieldSegmentProps = {
    segment: KeyedSegment;
} & Omit<SpanProps, "children">;
export declare function DateFieldSegment(props: DateFieldSegmentProps): JSX.Element;
