// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type SeparatorOrientation } from "../separator/separator.tsx";
import { type DivProps, type InputProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type OTPFieldValidationType = "numeric" | "alpha" | "alphanumeric" | "none";
export type OTPFieldInputMode = "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url";
export type OTPFieldChangeReason = "input-change" | "input-clear" | "input-paste" | "keyboard";
export type OTPFieldChangeDetails = {
    reason: OTPFieldChangeReason;
};
export type OTPFieldEntryReason = "input-change" | "input-paste";
export type OTPFieldEntryDetails = {
    reason: OTPFieldEntryReason;
};
export type OTPFieldContext = {
    value: string;
    length: number;
    activeIndex: number;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    focused: boolean;
    complete: boolean;
    mask: boolean;
    autoComplete: string;
    inputMode: OTPFieldInputMode | undefined;
    pattern: string | undefined;
    form: string | undefined;
    firstId: string;
    labelledBy: string | undefined;
    slots: HTMLInputElement[];
    revision: number;
    field: FieldContext | undefined;
    enter: (index: number, text: string, reason: OTPFieldEntryReason, element: HTMLInputElement) => void;
    edit: (next: string, focusIndex: number) => void;
    slotFocused: (index: number, element: HTMLInputElement) => void;
};
export declare const otpField: import("solid-js").Context<Accessor<OTPFieldContext>>;
export type OTPFieldRootProps = {
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string, details: OTPFieldChangeDetails) => void;
    onValueComplete?: (value: string, details: OTPFieldEntryDetails) => void;
    onValueInvalid?: (value: string, details: OTPFieldEntryDetails) => void;
    validationType?: OTPFieldValidationType;
    normalizeValue?: (value: string) => string;
    autoComplete?: string;
    inputMode?: OTPFieldInputMode;
    mask?: boolean;
    autoSubmit?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    id?: string;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange" | "id">;
export declare function OTPFieldRoot(props: OTPFieldRootProps): JSX.Element;
export declare function otpFieldInput(c: Accessor<OTPFieldContext>, ariaLabel: Accessor<string | undefined>): Accessor<PartProps>;
export declare function OTPFieldInput(props: Omit<InputProps, "value" | "defaultValue">): JSX.Element;
export declare function OTPFieldSeparator(props: {
    orientation?: SeparatorOrientation;
} & DivProps): JSX.Element;
