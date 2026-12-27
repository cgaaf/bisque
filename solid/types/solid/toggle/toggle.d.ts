// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type PartProps } from "../types.tsx";
import { type ToggleGroupContext } from "../toggle-group/context.tsx";
import { type ToolbarContext } from "../toolbar/context.tsx";
export type ToggleOptions = {
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
    disabled?: boolean;
    value?: string;
    native?: boolean;
};
export declare function toggle(group: Accessor<ToggleGroupContext>, bar: Accessor<ToolbarContext>, o: Accessor<ToggleOptions>): Accessor<PartProps>;
export type ToggleProps = {
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
    disabled?: boolean;
    value?: string;
} & Omit<ButtonProps, "value" | "disabled">;
export declare function Toggle(props: ToggleProps): import("@solidjs/web").JSX.Element;
