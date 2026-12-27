// Generated from src: change that.

import { type DivProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ToggleGroupOrientation = "horizontal" | "vertical";
export type ToggleGroupProps = {
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
    multiple?: boolean;
    disabled?: boolean;
    orientation?: ToggleGroupOrientation;
    loopFocus?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ToggleGroup(props: ToggleGroupProps): JSX.Element;
