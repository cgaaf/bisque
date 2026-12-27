// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ButtonProps, type AnchorProps, type InputProps, type PartProps } from "../types.tsx";
import { type ToolbarOrientation, type ToolbarContext, type ToolbarGroupContext } from "./context.tsx";
import { type SeparatorOrientation } from "../separator/separator.tsx";
import type { JSX } from "@solidjs/web";
export type ToolbarRootProps = {
    disabled?: boolean;
    orientation?: ToolbarOrientation;
    loopFocus?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ToolbarRoot(props: ToolbarRootProps): JSX.Element;
export type ToolbarButtonOptions = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    native?: boolean;
};
export declare function toolbarButton(c: Accessor<ToolbarContext>, g: Accessor<ToolbarGroupContext>, o: Accessor<ToolbarButtonOptions>): Accessor<PartProps>;
export type ToolbarButtonProps = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
} & Omit<ButtonProps, "disabled">;
export declare function ToolbarButton(props: ToolbarButtonProps): JSX.Element;
export declare function toolbarLink(c: Accessor<ToolbarContext>): Accessor<PartProps>;
export declare function ToolbarLink(props: AnchorProps): JSX.Element;
export type ToolbarInputOptions = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
};
export declare function toolbarInput(c: Accessor<ToolbarContext>, g: Accessor<ToolbarGroupContext>, o: Accessor<ToolbarInputOptions>): Accessor<PartProps>;
export type ToolbarInputProps = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
} & Omit<InputProps, "disabled">;
export declare function ToolbarInput(props: ToolbarInputProps): JSX.Element;
export type ToolbarGroupProps = {
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ToolbarGroup(props: ToolbarGroupProps): JSX.Element;
export declare function ToolbarSeparator(props: {
    orientation?: SeparatorOrientation;
} & DivProps): JSX.Element;
