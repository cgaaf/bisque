// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type RadioGroupContext = {
    value: string | undefined;
    name: string;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    initialValue: string | undefined;
    revision: number;
    select: (value: string) => void;
    setInput: (element: HTMLInputElement) => void;
};
export declare const radioGroup: import("solid-js").Context<Accessor<RadioGroupContext>>;
export type RadioGroupProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
} & DivProps;
export declare function RadioGroup(props: RadioGroupProps): JSX.Element;
export type RadioContext = {
    checked: boolean;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
};
export declare const radio: import("solid-js").Context<Accessor<RadioContext>>;
export type RadioRootProps = {
    value: string;
    disabled?: boolean;
    readOnly?: boolean;
    children?: JSX.Element;
} & Omit<InputProps, "value" | "name" | "disabled" | "checked" | "defaultChecked" | "readOnly" | "readonly" | "required" | "type" | "children">;
export declare function RadioRoot(props: RadioRootProps): JSX.Element;
export declare function RadioIndicator(props: SpanProps): JSX.Element;
