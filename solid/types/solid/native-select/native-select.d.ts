// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type PartProps, type SelectElementProps } from "../types.tsx";
export type NativeSelectProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
} & Omit<SelectElementProps, "value" | "multiple">;
export declare function nativeSelect(f: Accessor<FieldContext | undefined>, controlled: Accessor<string | undefined>, initial: string | undefined, onValueChange: Accessor<((value: string) => void) | undefined>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function NativeSelect(props: NativeSelectProps): import("@solidjs/web").JSX.Element;
