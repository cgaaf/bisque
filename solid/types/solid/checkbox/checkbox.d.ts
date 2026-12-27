// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type CheckboxContext = {
    checked: boolean;
    indeterminate: boolean;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
};
export declare const checkbox: import("solid-js").Context<Accessor<CheckboxContext>>;
export type CheckboxRootProps = {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    indeterminate?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    value?: string;
    parent?: boolean;
    children?: JSX.Element;
} & Omit<InputProps, "value" | "name" | "disabled" | "checked" | "defaultChecked" | "readOnly" | "readonly" | "required" | "type" | "children">;
export declare function CheckboxRoot(props: CheckboxRootProps): JSX.Element;
export declare function CheckboxIndicator(props: SpanProps): JSX.Element;
