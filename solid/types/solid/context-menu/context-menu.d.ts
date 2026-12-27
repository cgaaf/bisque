// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type MenuContext, type MenuPopupProps } from "../menu/menu.tsx";
import { type DivProps, type ButtonProps, type AnchorProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ContextMenuRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
};
export declare function ContextMenuRoot(props: ContextMenuRootProps): JSX.Element;
export type ContextMenuPoint = {
    x: number;
    y: number;
    width: number;
    height: number;
};
type ElementRef = (element: HTMLElement) => void;
type PlacePoint = (point: ContextMenuPoint) => void;
export declare function contextMenuTrigger(c: Accessor<MenuContext>, setElement: Accessor<ElementRef>, place: Accessor<PlacePoint>): Accessor<PartProps>;
export declare function contextMenuAnchor(c: Accessor<MenuContext>, point: Accessor<ContextMenuPoint>): Accessor<PartProps>;
export declare function ContextMenuButton(props: ButtonProps): JSX.Element;
export declare function ContextMenuTrigger(props: DivProps): JSX.Element;
export declare function ContextMenuPopup(props: MenuPopupProps): JSX.Element;
export declare function ContextMenuItem(props: {
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps): JSX.Element;
export declare function ContextMenuLinkItem(props: {
    closeOnClick?: boolean;
} & AnchorProps): JSX.Element;
export declare function ContextMenuCheckboxItem(props: {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps): JSX.Element;
export declare function ContextMenuRadioGroup(props: {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
} & DivProps): JSX.Element;
export declare function ContextMenuRadioItem(props: {
    value: string;
    disabled?: boolean;
    closeOnClick?: boolean;
} & DivProps): JSX.Element;
export declare function ContextMenuGroup(props: DivProps): JSX.Element;
export declare function ContextMenuGroupLabel(props: DivProps): JSX.Element;
export declare function ContextMenuSeparator(props: DivProps): JSX.Element;
export declare function ContextMenuSubmenuRoot(props: {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    children?: JSX.Element;
}): JSX.Element;
export declare function ContextMenuSubmenuTrigger(props: {
    disabled?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
} & ButtonProps): JSX.Element;
export {};
