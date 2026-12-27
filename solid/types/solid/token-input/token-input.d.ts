// Generated from src: change that.

import { type DivProps } from "../types.tsx";
export type TokenInputProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
    name?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    submitShortcut?: "enter" | "mod+enter";
} & Omit<DivProps, "children">;
export declare function TokenInput(props: TokenInputProps): import("@solidjs/web").JSX.Element;
