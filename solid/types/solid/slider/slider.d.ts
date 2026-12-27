// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type DivProps, type OutputProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type SliderOrientation = "horizontal" | "vertical";
export type SliderChangeReason = "track-press" | "drag" | "keyboard" | "input-change";
export type SliderChangeDetails = {
    reason: SliderChangeReason;
    activeThumbIndex: number;
};
export type SliderCommitDetails = {
    reason: SliderChangeReason;
};
export type SliderContext = {
    values: number[];
    formatted: string[];
    range: boolean;
    min: number;
    max: number;
    step: number;
    largeStep: number;
    minStepsBetweenValues: number;
    orientation: SliderOrientation;
    disabled: boolean;
    dragging: boolean;
    activeThumb: number;
    lastUsedThumb: number;
    inputIdPrefix: string;
    name: string | undefined;
    form: string | undefined;
    locale: string | string[] | undefined;
    format: Intl.NumberFormatOptions | undefined;
    labelledBy: string | undefined;
    field: FieldContext | undefined;
    setControl: (element: HTMLElement) => void;
    setActiveThumb: (index: number) => void;
    changeThumb: (index: number, value: number, reason: "keyboard" | "input-change") => void;
};
export declare const slider: import("solid-js").Context<Accessor<SliderContext>>;
export type SliderRootProps = {
    value?: number | number[];
    defaultValue?: number | number[];
    onValueChange?: (value: number | number[], details: SliderChangeDetails) => void;
    onValueCommitted?: (value: number | number[], details: SliderCommitDetails) => void;
    min?: number;
    max?: number;
    step?: number;
    largeStep?: number;
    minStepsBetweenValues?: number;
    orientation?: SliderOrientation;
    disabled?: boolean;
    name?: string;
    form?: string;
    format?: Intl.NumberFormatOptions;
    locale?: string | string[];
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;
export declare function SliderRoot(props: SliderRootProps): JSX.Element;
export declare function sliderControl(c: Accessor<SliderContext>): Accessor<PartProps>;
export declare function SliderControl(props: DivProps): JSX.Element;
export declare function sliderTrack(c: Accessor<SliderContext>): Accessor<PartProps>;
export declare function SliderTrack(props: DivProps): JSX.Element;
export declare function sliderIndicator(c: Accessor<SliderContext>): Accessor<PartProps>;
export declare function SliderIndicator(props: DivProps): JSX.Element;
export declare function sliderValue(c: Accessor<SliderContext>): Accessor<PartProps>;
export declare function SliderValue(props: Omit<OutputProps, "children">): JSX.Element;
export type SliderThumbProps = {
    index?: number;
    disabled?: boolean;
    "aria-label"?: string;
    getAriaLabel?: (index: number) => string;
    getAriaValueText?: (formattedValue: string, value: number, index: number) => string;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "aria-label">;
export declare function sliderThumb(c: Accessor<SliderContext>, index: Accessor<number>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function sliderThumbInput(c: Accessor<SliderContext>, index: Accessor<number>, disabled: Accessor<boolean>, label: Accessor<string | undefined>, valueText: Accessor<string | undefined>): Accessor<PartProps>;
export declare function SliderThumb(props: SliderThumbProps): JSX.Element;
