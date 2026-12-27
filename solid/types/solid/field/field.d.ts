// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FormValidationMode, type FormValues } from "../form/form.tsx";
import { type FieldControlProps } from "./control.tsx";
import { type DivProps, type LabelProps, type ParagraphProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ValidityKey = "badInput" | "customError" | "patternMismatch" | "rangeOverflow" | "rangeUnderflow" | "stepMismatch" | "tooLong" | "tooShort" | "typeMismatch" | "valueMissing";
export type ValidateResult = string | string[] | null | undefined;
export type FieldRootProps = {
    name?: string;
    disabled?: boolean;
    validate?: (value: unknown, formValues: FormValues) => ValidateResult;
    validationMode?: FormValidationMode;
    invalid?: boolean;
    dirty?: boolean;
    touched?: boolean;
} & DivProps;
export declare function FieldRoot(props: FieldRootProps): JSX.Element;
export declare function FieldLabel(props: LabelProps): JSX.Element;
export declare function FieldDescription(props: ParagraphProps): JSX.Element;
export type FieldErrorProps = {
    match?: boolean | ValidityKey;
} & DivProps;
export declare function FieldError(props: FieldErrorProps): JSX.Element;
export type FieldValidityState = {
    validity: import("../../src/internal/impl/field.ts").ValidityFlags;
    errors: string[];
    error: string;
    value: unknown;
    initialValue: unknown;
};
export declare const fieldValidity: import("solid-js").Context<Accessor<FieldValidityState>>;
export declare function FieldValidity(props: {
    children?: JSX.Element;
}): JSX.Element;
export declare function FieldControl(props: FieldControlProps): JSX.Element;
