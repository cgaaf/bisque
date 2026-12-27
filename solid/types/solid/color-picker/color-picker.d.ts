// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { Color, ColorSpace, ColorChannel, ColorFormat, ColorGamut } from "../../src/internal/color-picker.d.ts";
import { type ButtonProps, type CanvasProps, type DivProps, type InputProps, type SpanProps } from "../types.tsx";
export type ColorPickerContext = {
    value: string;
    color: Color;
    space: ColorSpace;
    gamut: ColorGamut;
    disabled: boolean;
    readOnly: boolean;
    revision: number;
    groupName: string;
    getChannelLabel: (channel: ColorChannel) => string;
    change: (next: Color, done: boolean) => void;
};
export declare const colorPicker: import("solid-js").Context<Accessor<ColorPickerContext>>;
export type ColorPickerRootProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onValueCommitted?: (value: string) => void;
    space?: ColorSpace;
    format?: ColorFormat;
    gamut?: ColorGamut;
    disabled?: boolean;
    readOnly?: boolean;
    name?: string;
    form?: string;
    getChannelLabel?: (channel: ColorChannel) => string;
} & DivProps;
export declare function ColorPickerRoot(props: ColorPickerRootProps): import("@solidjs/web").JSX.Element;
export type ColorPickerAreaContext = {
    x: ColorChannel;
    y: ColorChannel;
};
export declare const colorPickerArea: import("solid-js").Context<Accessor<ColorPickerAreaContext>>;
export type ColorPickerAreaProps = {
    x?: ColorChannel;
    y?: ColorChannel;
} & DivProps;
export declare function ColorPickerArea(props: ColorPickerAreaProps): import("@solidjs/web").JSX.Element;
export declare function ColorPickerAreaCanvas(props: CanvasProps): import("@solidjs/web").JSX.Element;
export declare function ColorPickerAreaThumb(props: DivProps): import("@solidjs/web").JSX.Element;
export type ColorPickerSliderProps = {
    channel?: ColorChannel;
    orientation?: "horizontal" | "vertical";
} & Omit<InputProps, "value" | "min" | "max" | "step">;
export declare function ColorPickerSlider(props: ColorPickerSliderProps): import("@solidjs/web").JSX.Element;
export type ColorPickerChannelInputProps = {
    channel: ColorChannel;
} & Omit<InputProps, "value" | "min" | "max" | "step">;
export declare function ColorPickerChannelInput(props: ColorPickerChannelInputProps): import("@solidjs/web").JSX.Element;
export declare function ColorPickerInput(props: Omit<InputProps, "value">): import("@solidjs/web").JSX.Element;
export declare function ColorPickerSwatch(props: SpanProps): import("@solidjs/web").JSX.Element;
export declare function ColorPickerSwatches(props: DivProps): import("@solidjs/web").JSX.Element;
export type ColorPickerSwatchItemProps = {
    value: string;
} & Omit<InputProps, "value">;
export declare function ColorPickerSwatchItem(props: ColorPickerSwatchItemProps): import("@solidjs/web").JSX.Element;
export declare function ColorPickerEyeDropper(props: ButtonProps): import("@solidjs/web").JSX.Element;
