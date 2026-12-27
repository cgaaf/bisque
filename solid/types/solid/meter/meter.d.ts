// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type MeterContext = {
    value: number;
    clamped: number;
    percent: number;
    formatted: string;
    setLabelId: (id: string | undefined) => void;
};
export declare const meter: import("solid-js").Context<Accessor<MeterContext>>;
export type MeterRootProps = {
    value: number;
    min?: number;
    max?: number;
    format?: Intl.NumberFormatOptions;
    locale?: string | string[];
    getAriaValueText?: (formattedValue: string, value: number) => string;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function MeterRoot(props: MeterRootProps): JSX.Element;
export declare function MeterTrack(props: DivProps): JSX.Element;
export declare function meterIndicator(c: Accessor<MeterContext>): Accessor<PartProps>;
export declare function MeterIndicator(props: DivProps): JSX.Element;
export declare function meterValue(): PartProps;
export declare function MeterValue(props: Omit<SpanProps, "children">): JSX.Element;
export declare function meterLabel(c: Accessor<MeterContext>, id: Accessor<string>): Accessor<PartProps>;
export declare function MeterLabel(props: SpanProps): JSX.Element;
