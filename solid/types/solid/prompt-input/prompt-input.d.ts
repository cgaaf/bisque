// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type TextareaComponentProps } from "../textarea/textarea.tsx";
import { type ButtonProps, type FormProps, type PartProps } from "../types.tsx";
export type PromptInputContext = {
    value: string;
    setValue: (value: string) => void;
    replying: boolean;
    sending: boolean;
    disabled: boolean;
    ready: boolean;
    touch: boolean;
    stop: () => void;
    setField: (element: HTMLElement) => void;
};
export declare const promptInput: import("solid-js").Context<Accessor<PromptInputContext>>;
export type PromptInputRootProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onSend?: (text: string) => void | Promise<void>;
    onSendError?: (error: unknown) => void;
    replying?: boolean;
    onStop?: () => void;
    disabled?: boolean;
} & Omit<FormProps, "onSubmit">;
export declare function PromptInputRoot(props: PromptInputRootProps): import("@solidjs/web").JSX.Element;
export declare function PromptInputField(props: Omit<TextareaComponentProps, "value" | "defaultValue" | "onValueChange">): import("@solidjs/web").JSX.Element;
export declare function promptInputSend(c: Accessor<PromptInputContext>): Accessor<PartProps>;
export declare function PromptInputSend(props: ButtonProps): import("@solidjs/web").JSX.Element;
