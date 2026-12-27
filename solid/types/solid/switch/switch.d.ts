// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type SwitchContext = {
    checked: boolean;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
};
export declare const switchContext: import("solid-js").Context<Accessor<SwitchContext>>;
export type SwitchRootProps = {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    value?: string;
    children?: JSX.Element;
} & Omit<InputProps, "value" | "name" | "disabled" | "checked" | "defaultChecked" | "readOnly" | "readonly" | "required" | "type" | "role" | "children">;
export declare function SwitchRoot(props: SwitchRootProps): JSX.Element;
export declare function SwitchThumb(props: SpanProps): JSX.Element;
