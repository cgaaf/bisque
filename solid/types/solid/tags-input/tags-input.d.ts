// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type DivProps, type ButtonProps, type SpanProps, type InputProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TagsInputInvalidReason = import("../../src/internal/impl/tags-input.ts").TagsInputInvalidReason;
export type TagsInputInvalidDetails = import("../../src/internal/impl/tags-input.ts").TagsInputInvalidDetails;
export type TagsInputItem = {
    index: number;
    value: string;
};
export type TagsInputMessages = {
    highlighted?: (value: string) => string;
    removed?: (value: string) => string;
    cleared?: string;
};
export type TagsInputContext = {
    value: string[];
    tags: TagsInputItem[];
    inputValue: string;
    highlightedIndex: number | undefined;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    addOnPaste: boolean;
    field: FieldContext | undefined;
    setInput: (element: HTMLInputElement) => void;
    changeText: (text: string, composing: boolean) => void;
    submit: (text: string) => void;
    paste: (text: string) => void;
    blurred: (text: string) => void;
    highlight: (index: number | undefined) => void;
    removeAt: (index: number, then: "previous" | "next" | "none") => void;
    clear: () => void;
    focusInput: () => void;
};
export declare const tagsInput: import("solid-js").Context<Accessor<TagsInputContext>>;
export type TagsInputRootProps = {
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
    inputValue?: string;
    onInputValueChange?: (value: string) => void;
    max?: number;
    allowDuplicates?: boolean;
    delimiter?: string | null;
    addOnBlur?: boolean;
    addOnPaste?: boolean;
    validate?: (value: string) => boolean;
    onValueInvalid?: (details: TagsInputInvalidDetails) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    messages?: TagsInputMessages;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;
export declare function TagsInputRoot(props: TagsInputRootProps): JSX.Element;
export declare function tagsInputControl(c: Accessor<TagsInputContext>): Accessor<PartProps>;
export declare function TagsInputControl(props: DivProps): JSX.Element;
export type TagsInputTagContext = {
    index: number;
    value: string;
    highlighted: boolean;
};
export declare const tagsInputTagState: import("solid-js").Context<Accessor<TagsInputTagContext>>;
export declare function tagsInputTag(c: Accessor<TagsInputContext>, index: Accessor<number>): Accessor<PartProps>;
export type TagsInputTagProps = {
    index: number;
} & DivProps;
export declare function TagsInputTag(props: TagsInputTagProps): JSX.Element;
export declare function TagsInputTagText(props: SpanProps): JSX.Element;
export declare function tagsInputTagRemove(c: Accessor<TagsInputContext>, index: Accessor<number>, value: Accessor<string>): Accessor<PartProps>;
export declare function TagsInputTagRemove(props: ButtonProps): JSX.Element;
export declare function tagsInputInput(c: Accessor<TagsInputContext>): Accessor<PartProps>;
export declare function TagsInputInput(props: Omit<InputProps, "value" | "type">): JSX.Element;
export declare function tagsInputClear(c: Accessor<TagsInputContext>): Accessor<PartProps>;
export declare function TagsInputClear(props: {
    keepMounted?: boolean;
} & ButtonProps): JSX.Element;
