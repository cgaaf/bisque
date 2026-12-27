// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
type HoverGroup = import("../../src/internal/impl/overlay.ts").HoverGroup;
export type TooltipProviderContext = {
    delay: number | undefined;
    closeDelay: number | undefined;
    group: HoverGroup | undefined;
};
export declare const tooltipProvider: import("solid-js").Context<Accessor<TooltipProviderContext>>;
export type TooltipProviderProps = {
    delay?: number;
    closeDelay?: number;
    timeout?: number;
    children?: JSX.Element;
};
export declare function TooltipProvider(props: TooltipProviderProps): JSX.Element;
export type TooltipContext = PopoverState & {
    disabled: boolean;
    hoverablePopup: boolean;
};
export declare const tooltip: import("solid-js").Context<Accessor<TooltipContext>>;
export type TooltipRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    disableHoverablePopup?: boolean;
    children?: JSX.Element;
};
export declare function TooltipRoot(props: TooltipRootProps): JSX.Element;
export type TooltipTriggerProps = {
    delay?: number;
    closeDelay?: number;
    closeOnClick?: boolean;
} & ButtonProps;
type TooltipTiming = {
    delay?: number;
    closeDelay?: number;
    closeOnClick?: boolean;
};
export declare function tooltipTrigger(c: Accessor<TooltipContext>, provider: Accessor<TooltipProviderContext>, props: Accessor<TooltipTiming>): Accessor<PartProps>;
export declare function TooltipTrigger(props: TooltipTriggerProps): JSX.Element;
export type TooltipTriggerGroupProps = {
    onValueChange?: (value: string) => void;
    delay?: number;
    closeDelay?: number;
    closeOnClick?: boolean;
} & DivProps;
export declare function tooltipTriggerGroup(c: Accessor<TooltipContext>, provider: Accessor<TooltipProviderContext>, props: Accessor<TooltipTiming & {
    onValueChange?: (value: string) => void;
}>): Accessor<PartProps>;
export declare function TooltipTriggerGroup(props: TooltipTriggerGroupProps): JSX.Element;
export declare function tooltipGroupTrigger(value: string): PartProps;
export type TooltipPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function tooltipPopup(c: Accessor<TooltipContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function TooltipPopup(props: TooltipPopupProps): JSX.Element;
export declare function tooltipArrow(c: Accessor<TooltipContext>): Accessor<PartProps>;
export declare function TooltipArrow(props: DivProps): JSX.Element;
export {};
