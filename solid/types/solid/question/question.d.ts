// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type DivProps, type InputProps, type LabelProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type QuestionVerdictKind = "correct" | "incorrect" | "missed";
export type QuestionContext = {
    multiple: boolean;
    disabled: boolean;
    name: string | undefined;
    required: boolean;
    locked: boolean;
    full: boolean;
    revealed: boolean;
    isChosen: (value: string) => boolean;
    isRight: (value: string) => boolean;
    isRuledOut: (value: string) => boolean;
    isExclusive: (value: string) => boolean;
    toggleRuledOut: (value: string) => void;
};
export declare const question: import("solid-js").Context<Accessor<QuestionContext>>;
export type QuestionRootProps = {
    multiple?: boolean;
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
    max?: number;
    exclusive?: string[];
    ruledOut?: string[];
    defaultRuledOut?: string[];
    onRuledOutChange?: (ruledOut: string[]) => void;
    answer?: string[];
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
} & DivProps;
export declare function QuestionRoot(props: QuestionRootProps): JSX.Element;
export type QuestionChoiceContext = {
    value: string;
    controlId: string;
    labelId: string;
    verdictId: string;
    disabled: boolean;
    canRuleOut: boolean;
    verdict: QuestionVerdictKind | undefined;
};
export declare const questionChoice: import("solid-js").Context<Accessor<QuestionChoiceContext>>;
export type QuestionChoiceProps = {
    value: string;
    disabled?: boolean;
} & Omit<DivProps, "value">;
export declare function QuestionChoice(props: QuestionChoiceProps): JSX.Element;
export type QuestionControlProps = {
    children?: JSX.Element;
} & Omit<InputProps, "id" | "value" | "name" | "disabled" | "checked" | "defaultChecked" | "readOnly" | "readonly" | "required" | "type" | "children">;
export declare function QuestionControl(props: QuestionControlProps): JSX.Element;
export declare function QuestionLabel(props: Omit<LabelProps, "id" | "for">): JSX.Element;
export declare function QuestionRuleOut(props: Omit<ButtonProps, "id">): JSX.Element;
export type QuestionVerdictProps = {
    getVerdictLabel?: (verdict: QuestionVerdictKind) => string;
} & Omit<SpanProps, "children" | "id">;
export declare function QuestionVerdict(props: QuestionVerdictProps): JSX.Element;
