// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type InputComponentProps } from "../input/input.tsx";
import { type DivProps, type ButtonProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type PasswordInputContext = {
    visible: boolean;
    disabled: boolean;
    inputId: string;
    toggle: () => void;
    setInput: (element: HTMLInputElement) => void;
};
export declare const passwordInput: import("solid-js").Context<Accessor<PasswordInputContext>>;
export type PasswordInputRootProps = {
    visible?: boolean;
    defaultVisible?: boolean;
    onVisibleChange?: (visible: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function PasswordInputRoot(props: PasswordInputRootProps): JSX.Element;
export declare function PasswordInputControl(props: InputComponentProps): JSX.Element;
export declare function passwordInputToggle(c: Accessor<PasswordInputContext>): Accessor<PartProps>;
export declare function PasswordInputToggle(props: ButtonProps): JSX.Element;
