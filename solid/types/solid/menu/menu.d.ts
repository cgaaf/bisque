// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type AnchorProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type MenuOpenFocus = "none" | "container" | "first-item" | "last-item";
export type MenuContext = PopoverState & {
    menuId: string;
    openFocus: MenuOpenFocus;
    openWith: (focus: MenuOpenFocus) => void;
    disabled: boolean;
    closeTree: () => void;
    isSubmenu: boolean;
    moveInMenubar: (direction: number) => void;
};
export declare const menu: import("solid-js").Context<Accessor<MenuContext>>;
export type MenubarContext = {
    present: boolean;
    orientation: "horizontal" | "vertical";
    disabled: boolean;
    loop: boolean;
    openMenu: string | undefined;
    openFocus: MenuOpenFocus;
    element: HTMLElement | undefined;
    setOpenMenu: (id: string | undefined, focus: MenuOpenFocus) => void;
};
export declare const menubar: import("solid-js").Context<Accessor<MenubarContext>>;
export type MenuRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
};
export declare function MenuRoot(props: MenuRootProps): JSX.Element;
export declare function menuTrigger(c: Accessor<MenuContext>, bar: Accessor<MenubarContext>): Accessor<PartProps>;
export declare function MenuTrigger(props: ButtonProps): JSX.Element;
export type MenuPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function menuPopup(c: Accessor<MenuContext>, bar: Accessor<MenubarContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function MenuPopup(props: MenuPopupProps): JSX.Element;
export type MenuItemProps = {
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps;
export declare function menuItem(c: Accessor<MenuContext>, disabled: Accessor<boolean>, closeOnClick: Accessor<boolean>): Accessor<PartProps>;
export declare function MenuItem(props: MenuItemProps): JSX.Element;
export type MenuLinkItemProps = {
    closeOnClick?: boolean;
} & AnchorProps;
export declare function menuLinkItem(c: Accessor<MenuContext>, closeOnClick: Accessor<boolean>): Accessor<PartProps>;
export declare function MenuLinkItem(props: MenuLinkItemProps): JSX.Element;
export type MenuCheckboxItemProps = {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps;
export declare function MenuCheckboxItem(props: MenuCheckboxItemProps): JSX.Element;
export type MenuRadioGroupContext = {
    value: string | undefined;
    select: (value: string) => void;
};
export declare const menuRadioGroup: import("solid-js").Context<Accessor<MenuRadioGroupContext>>;
export type MenuRadioGroupProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
} & DivProps;
export declare function MenuRadioGroup(props: MenuRadioGroupProps): JSX.Element;
export type MenuRadioItemProps = {
    value: string;
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps;
export declare function MenuRadioItem(props: MenuRadioItemProps): JSX.Element;
export type MenuGroupContext = {
    labelId: string | undefined;
    setLabelId: (id: string | undefined) => void;
};
export declare const menuGroup: import("solid-js").Context<Accessor<MenuGroupContext>>;
export declare function MenuGroup(props: DivProps): JSX.Element;
export declare function MenuGroupLabel(props: DivProps): JSX.Element;
export declare function MenuSeparator(props: DivProps): JSX.Element;
export type MenuSubmenuRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
};
export declare function MenuSubmenuRoot(props: MenuSubmenuRootProps): JSX.Element;
export type MenuSubmenuTriggerProps = {
    disabled?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
} & ButtonProps;
export declare function menuSubmenuTrigger(c: Accessor<MenuContext>, disabled: Accessor<boolean>, props: Accessor<{
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
}>): Accessor<PartProps>;
export declare function MenuSubmenuTrigger(props: MenuSubmenuTriggerProps): JSX.Element;
export declare function menuArrow(c: Accessor<MenuContext>): Accessor<PartProps>;
export declare function MenuArrow(props: DivProps): JSX.Element;
