// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ProgressStatus = "indeterminate" | "progressing" | "complete";
export type ProgressContext = {
    value: number | null;
    clamped: number | null;
    percent: number | null;
    formatted: string;
    status: ProgressStatus;
    setLabelId: (id: string | undefined) => void;
};
export declare const progress: import("solid-js").Context<Accessor<ProgressContext>>;
export type ProgressRootProps = {
    value: number | null;
    min?: number;
    max?: number;
    format?: Intl.NumberFormatOptions;
    locale?: string | string[];
    getAriaValueText?: (formattedValue: string, value: number | null) => string;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ProgressRoot(props: ProgressRootProps): JSX.Element;
export declare function progressTrack(c: Accessor<ProgressContext>): Accessor<PartProps>;
export declare function ProgressTrack(props: DivProps): JSX.Element;
export declare function progressIndicator(c: Accessor<ProgressContext>): Accessor<PartProps>;
export declare function ProgressIndicator(props: DivProps): JSX.Element;
export declare function progressValue(c: Accessor<ProgressContext>): Accessor<PartProps>;
export declare function ProgressValue(props: Omit<SpanProps, "children">): JSX.Element;
export declare function progressLabel(c: Accessor<ProgressContext>, id: Accessor<string>): Accessor<PartProps>;
export declare function ProgressLabel(props: SpanProps): JSX.Element;
