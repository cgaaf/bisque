// Generated from src: change that.

import { type TextareaProps } from "../types.tsx";
export type TextareaComponentProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    submitShortcut?: "enter" | "mod+enter";
} & Omit<TextareaProps, "value">;
export declare function Textarea(props: TextareaComponentProps): import("@solidjs/web").JSX.Element;
