// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type DetailsProps, type SummaryProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type AccordionOrientation = "vertical" | "horizontal";
export type AccordionContext = {
    value: string[];
    isOpen: (item: string) => boolean;
    disabled: boolean;
    orientation: AccordionOrientation;
    loopFocus: boolean;
    setItemOpen: (item: string, open: boolean) => void;
};
export declare const accordion: import("solid-js").Context<Accessor<AccordionContext>>;
export type AccordionRootProps = {
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
    multiple?: boolean;
    disabled?: boolean;
    orientation?: AccordionOrientation;
    loopFocus?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function AccordionRoot(props: AccordionRootProps): JSX.Element;
export type AccordionItemContext = {
    value: string;
    open: boolean;
    disabled: boolean;
    triggerId: string;
    panelId: string;
    setOpen: (open: boolean) => void;
    setPanel: (element: HTMLElement) => void;
};
export declare const accordionItem: import("solid-js").Context<Accessor<AccordionItemContext>>;
export type AccordionItemProps = {
    value?: string;
    disabled?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: JSX.Element;
} & Omit<DetailsProps, "children" | "open" | "name">;
export declare function AccordionItem(props: AccordionItemProps): JSX.Element;
export declare function accordionTrigger(root: Accessor<AccordionContext>, item: Accessor<AccordionItemContext>): Accessor<PartProps>;
export declare function AccordionTrigger(props: SummaryProps): JSX.Element;
export declare function accordionPanel(root: Accessor<AccordionContext>, item: Accessor<AccordionItemContext>): Accessor<PartProps>;
export declare function AccordionPanel(props: DivProps): JSX.Element;
