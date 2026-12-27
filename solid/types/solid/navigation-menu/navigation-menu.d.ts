// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type AnchorProps, type NavProps, type ListProps, type ListItemProps, type SpanProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type NavigationMenuOrientation = "horizontal" | "vertical";
export type NavigationMenuOpenReason = "hover" | "click" | "keyboard";
export type NavigationMenuDirection = "left" | "right" | "up" | "down" | undefined;
export type NavigationMenuContext = {
    value: string | undefined;
    orientation: NavigationMenuOrientation;
    openReason: NavigationMenuOpenReason;
    activationDirection: NavigationMenuDirection;
    enter: boolean;
    delay: number;
    closeDelay: number;
    setValue: (value: string | undefined, reason: NavigationMenuOpenReason, trigger: HTMLElement | undefined) => void;
};
export declare const navigationMenu: import("solid-js").Context<Accessor<NavigationMenuContext>>;
export type NavigationMenuRootProps = {
    value?: string | null;
    defaultValue?: string;
    onValueChange?: (value: string | null) => void;
    orientation?: NavigationMenuOrientation;
    delay?: number;
    closeDelay?: number;
    children?: JSX.Element;
} & Omit<NavProps, "children">;
export declare function NavigationMenuRoot(props: NavigationMenuRootProps): JSX.Element;
type ElementRef = (element: HTMLElement) => void;
export declare function navigationMenuList(nav: Accessor<NavigationMenuContext>, setElement: Accessor<ElementRef>): Accessor<PartProps>;
export declare function NavigationMenuList(props: ListProps): JSX.Element;
export type NavigationMenuItemContext = PopoverState & {
    value: string;
    active: boolean;
};
export declare const navigationMenuItem: import("solid-js").Context<Accessor<NavigationMenuItemContext>>;
export type NavigationMenuItemProps = {
    value?: string;
    children?: JSX.Element;
} & Omit<ListItemProps, "children" | "value">;
export declare function NavigationMenuItem(props: NavigationMenuItemProps): JSX.Element;
export type NavigationMenuTriggerProps = {
    disabled?: boolean;
} & ButtonProps;
export declare function navigationMenuTrigger(nav: Accessor<NavigationMenuContext>, item: Accessor<NavigationMenuItemContext>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function NavigationMenuTrigger(props: NavigationMenuTriggerProps): JSX.Element;
export declare function NavigationMenuIcon(props: SpanProps): JSX.Element;
export type NavigationMenuContentContext = {
    inside: boolean;
};
export declare const navigationMenuContentScope: import("solid-js").Context<Accessor<NavigationMenuContentContext>>;
export type NavigationMenuContentProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function navigationMenuContent(nav: Accessor<NavigationMenuContext>, item: Accessor<NavigationMenuItemContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function NavigationMenuContent(props: NavigationMenuContentProps): JSX.Element;
export type NavigationMenuLinkProps = {
    active?: boolean;
    closeOnClick?: boolean;
} & AnchorProps;
export declare function navigationMenuLink(nav: Accessor<NavigationMenuContext>, content: Accessor<NavigationMenuContentContext>, active: Accessor<boolean>, closeOnClick: Accessor<boolean>): Accessor<PartProps>;
export declare function NavigationMenuLink(props: NavigationMenuLinkProps): JSX.Element;
export declare function navigationMenuArrow(c: Accessor<NavigationMenuItemContext>): Accessor<PartProps>;
export declare function NavigationMenuArrow(props: DivProps): JSX.Element;
export {};
