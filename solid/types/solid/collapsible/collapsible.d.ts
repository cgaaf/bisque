// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DetailsProps, type SummaryProps, type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type CollapsibleContext = {
    open: boolean;
    disabled: boolean;
    panelId: string;
    setOpen: (open: boolean) => void;
    setPanel: (element: HTMLElement) => void;
};
export declare const collapsible: import("solid-js").Context<Accessor<CollapsibleContext>>;
export type CollapsibleRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DetailsProps, "children" | "open">;
export declare function CollapsibleRoot(props: CollapsibleRootProps): JSX.Element;
export declare function collapsibleTrigger(c: Accessor<CollapsibleContext>): Accessor<PartProps>;
export declare function CollapsibleTrigger(props: SummaryProps): JSX.Element;
export declare function collapsiblePanel(c: Accessor<CollapsibleContext>): Accessor<PartProps>;
export declare function CollapsiblePanel(props: DivProps): JSX.Element;
