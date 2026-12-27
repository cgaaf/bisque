// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FormProps } from "../types.tsx";
export type FormValidationMode = "onSubmit" | "onBlur" | "onChange";
export type FormErrors = import("../../src/internal/impl/field.ts").FormErrors;
export type FormValues = import("../../src/internal/impl/field.ts").FormValues;
export type FormAnswer = import("../../src/internal/impl/field.ts").FormAnswer;
export type FormRegistry = import("../../src/internal/impl/field.ts").FormRegistry;
export type FormContext = {
    registry: FormRegistry;
    errors: FormErrors;
    validationMode: FormValidationMode;
    submitted: boolean;
    submitting: boolean;
    answer: FormAnswer;
    clearError: (name: string) => void;
};
export declare const form: import("solid-js").Context<Accessor<FormContext | undefined>>;
export type FormRootProps = {
    validationMode?: FormValidationMode;
    errors?: FormErrors;
    onFormSubmit?: (values: FormValues) => FormErrors | void | Promise<FormErrors | void>;
    onFormError?: (error: unknown) => void;
    onSubmit?: (event: SubmitEvent) => void;
} & Omit<FormProps, "onSubmit">;
export declare function Form(props: FormRootProps): import("@solidjs/web").JSX.Element;
