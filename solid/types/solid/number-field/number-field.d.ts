// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type DivProps, type InputProps, type ButtonProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type NumberFieldChangeReason = "input-change" | "input-clear" | "input-blur" | "keyboard" | "increment-press" | "decrement-press" | "wheel" | "scrub";
export type NumberFieldChangeDetails = {
    reason: NumberFieldChangeReason;
};
export type StepModifiers = {
    shiftKey: boolean;
    altKey: boolean;
};
export type NumberFieldContext = {
    value: number | null;
    inputValue: string;
    editing: boolean;
    min: number | undefined;
    max: number | undefined;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    scrubbing: boolean;
    locale: string | string[] | undefined;
    format: Intl.NumberFormatOptions | undefined;
    allowWheelScrub: boolean;
    inputId: string;
    field: FieldContext | undefined;
    setInput: (element: HTMLInputElement) => void;
    setInputId: (id: string | undefined) => void;
    setScrubbing: (scrubbing: boolean) => void;
    focusInput: () => void;
    stepFrom: (base: number | null, direction: number, times: number, modifiers: StepModifiers | undefined, reason: NumberFieldChangeReason, commitNow: boolean) => void;
    type: (text: string) => void;
    finishEditing: () => void;
    jump: (next: number, reason: NumberFieldChangeReason) => void;
    commit: (reason: NumberFieldChangeReason) => void;
};
export declare const numberField: import("solid-js").Context<Accessor<NumberFieldContext>>;
export type NumberFieldRootProps = {
    value?: number | null;
    defaultValue?: number | null;
    onValueChange?: (value: number | null, details: NumberFieldChangeDetails) => void;
    onValueCommitted?: (value: number | null, details: NumberFieldChangeDetails) => void;
    min?: number;
    max?: number;
    step?: number;
    smallStep?: number;
    largeStep?: number;
    snapOnStep?: boolean;
    allowOutOfRange?: boolean;
    allowWheelScrub?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    format?: Intl.NumberFormatOptions;
    locale?: string | string[];
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;
export declare function NumberFieldRoot(props: NumberFieldRootProps): JSX.Element;
export declare function numberFieldGroup(c: Accessor<NumberFieldContext>): Accessor<PartProps>;
export declare function NumberFieldGroup(props: DivProps): JSX.Element;
export declare function numberFieldInput(c: Accessor<NumberFieldContext>): Accessor<PartProps>;
export declare function NumberFieldInput(props: Omit<InputProps, "value" | "type">): JSX.Element;
export declare function numberFieldStepper(c: Accessor<NumberFieldContext>, direction: Accessor<number>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function NumberFieldIncrement(props: ButtonProps): JSX.Element;
export declare function NumberFieldDecrement(props: ButtonProps): JSX.Element;
export type NumberFieldScrubAreaContext = {
    scrubbing: boolean;
    x: number;
    y: number;
    cursor: boolean;
    direction: "horizontal" | "vertical";
    setCursor: (element: HTMLElement) => void;
};
export declare const numberFieldScrubArea: import("solid-js").Context<Accessor<NumberFieldScrubAreaContext>>;
export type NumberFieldScrubAreaProps = {
    direction?: "horizontal" | "vertical";
    pixelSensitivity?: number;
    teleportDistance?: number;
    children?: JSX.Element;
} & Omit<SpanProps, "children">;
export declare function NumberFieldScrubArea(props: NumberFieldScrubAreaProps): JSX.Element;
export declare function NumberFieldScrubAreaCursor(props: SpanProps): JSX.Element;
