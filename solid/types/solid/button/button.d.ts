// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type PartProps } from "../types.tsx";
export type ButtonOptions = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    native?: boolean;
    composite?: boolean;
};
export declare function button(o: Accessor<ButtonOptions>): Accessor<PartProps>;
export declare function gateButtonHandlers(external: Accessor<any>, disabled: Accessor<boolean>): Accessor<any>;
export type ButtonRootProps = {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
} & Omit<ButtonProps, "disabled">;
export declare function Button(props: ButtonRootProps): import("@solidjs/web").JSX.Element;
