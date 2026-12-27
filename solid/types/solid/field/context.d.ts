// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PartProps } from "../types.tsx";
export type FieldValidityData = import("../../src/internal/impl/field.ts").FieldValidity;
export type NativeControl = import("../../src/internal/impl/field.ts").NativeControl;
export type FieldState = {
    disabled: boolean;
    touched: boolean;
    dirty: boolean;
    valid: boolean | null;
    filled: boolean;
    focused: boolean;
};
export type FieldContext = {
    controlId: string;
    labelId: string | undefined;
    describedBy: string | undefined;
    name: string | undefined;
    disabled: boolean;
    state: FieldState;
    validity: FieldValidityData;
    initialValue: unknown;
    setValue: (value: unknown) => void;
    reset: (value: unknown) => void;
    setInput: (element: NativeControl) => void;
    setControl: (element: HTMLElement) => void;
    setFocused: (focused: boolean) => void;
    setLabelId: (id: string | undefined) => void;
    addDescription: (id: string) => void;
    removeDescription: (id: string) => void;
    setErrorId: (id: string | undefined) => void;
};
export declare const field: import("solid-js").Context<Accessor<FieldContext | undefined>>;
export declare function fieldStateAttributes(s: Accessor<FieldState | undefined>): Accessor<PartProps>;
export declare function fieldControlProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps>;
export declare function fieldInputProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps>;
export declare function fieldGroupProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps>;
