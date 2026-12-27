// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ButtonProps, type SpanProps, type ListItemProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type StepperOrientation = "horizontal" | "vertical";
export type StepStatus = "complete" | "current" | "upcoming";
export type StepEntry = import("../../src/internal/impl/stepper.ts").StepEntry;
export type StepperContext = {
    value: string | undefined;
    steps: StepEntry[];
    orientation: StepperOrientation;
    linear: boolean;
    next: string | undefined;
    previous: string | undefined;
    rootId: string;
    select: (value: string) => void;
    setList: (element: HTMLElement) => void;
};
export declare const stepper: import("solid-js").Context<Accessor<StepperContext>>;
export type StepperRootProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    linear?: boolean;
    orientation?: StepperOrientation;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function StepperRoot(props: StepperRootProps): JSX.Element;
export type StepperListProps = {
    loopFocus?: boolean;
} & import("../../src/internal/impl/types.ts").ElementProps<"ol">;
export declare function StepperList(props: StepperListProps): JSX.Element;
export type StepperItemContext = {
    value: string;
    status: StepStatus;
    disabled: boolean;
    titleId: string | undefined;
    descriptionId: string | undefined;
    setTitleId: (id: string | undefined) => void;
    setDescriptionId: (id: string | undefined) => void;
};
export declare const stepperItem: import("solid-js").Context<Accessor<StepperItemContext>>;
export type StepperItemProps = {
    value: string;
    disabled?: boolean;
    completed?: boolean;
    children?: JSX.Element;
} & Omit<ListItemProps, "value" | "children">;
export declare function StepperItem(props: StepperItemProps): JSX.Element;
export declare function stepperTrigger(c: Accessor<StepperContext>, s: Accessor<StepperItemContext>): Accessor<PartProps>;
export declare function StepperTrigger(props: ButtonProps): JSX.Element;
export declare function StepperTitle(props: SpanProps): JSX.Element;
export declare function StepperDescription(props: SpanProps): JSX.Element;
export type StepperPanelProps = {
    value: string;
    keepMounted?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function StepperPanel(props: StepperPanelProps): JSX.Element;
export declare function stepperPrevious(c: Accessor<StepperContext>): Accessor<PartProps>;
export declare function stepperNext(c: Accessor<StepperContext>): Accessor<PartProps>;
export declare function StepperPrevious(props: ButtonProps): JSX.Element;
export declare function StepperNext(props: ButtonProps): JSX.Element;
