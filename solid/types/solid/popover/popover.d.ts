// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type HeadingProps, type ParagraphProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type PopoverContext = PopoverState & {
    titleId: string | undefined;
    descriptionId: string | undefined;
    setTitleId: (id: string | undefined) => void;
    setDescriptionId: (id: string | undefined) => void;
};
export declare const popover: import("solid-js").Context<Accessor<PopoverContext>>;
export type PopoverRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: JSX.Element;
};
export declare function PopoverRoot(props: PopoverRootProps): JSX.Element;
export type PopoverTriggerProps = {
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
} & ButtonProps;
export declare function popoverTrigger(c: Accessor<PopoverContext>, props: Accessor<{
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
}>): Accessor<PartProps>;
export declare function PopoverTrigger(props: PopoverTriggerProps): JSX.Element;
export type PopoverTriggerGroupProps = {
    onValueChange?: (value: string) => void;
} & DivProps;
export declare function popoverTriggerGroup(c: Accessor<PopoverContext>, props: Accessor<{
    onValueChange?: (value: string) => void;
}>): Accessor<PartProps>;
export declare function PopoverTriggerGroup(props: PopoverTriggerGroupProps): JSX.Element;
export declare function popoverGroupTrigger(value: string): PartProps;
export type PopoverPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function popoverPopup(c: Accessor<PopoverContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function PopoverPopup(props: PopoverPopupProps): JSX.Element;
export declare function PopoverTitle(props: HeadingProps): JSX.Element;
export declare function PopoverDescription(props: ParagraphProps): JSX.Element;
export declare function popoverClose(c: Accessor<PopoverContext>): Accessor<PartProps>;
export declare function PopoverClose(props: ButtonProps): JSX.Element;
export declare function popoverArrow(c: Accessor<PopoverContext>): Accessor<PartProps>;
export declare function PopoverArrow(props: DivProps): JSX.Element;
