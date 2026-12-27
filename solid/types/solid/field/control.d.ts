// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "./context.tsx";
import { type InputProps, type PartProps } from "../types.tsx";
export type FieldControlProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
} & Omit<InputProps, "value">;
export declare function fieldControl(f: Accessor<FieldContext | undefined>, controlled: Accessor<string | undefined>, initial: string, onValueChange: Accessor<((value: string) => void) | undefined>, disabled: Accessor<boolean>): Accessor<PartProps>;
