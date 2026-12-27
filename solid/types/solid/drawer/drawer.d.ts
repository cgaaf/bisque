// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DialogContext } from "../dialog/dialog.tsx";
import { type ButtonProps, type DialogElementProps, type DivProps, type HeadingProps, type ParagraphProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type DrawerSwipeDirection = "up" | "down" | "left" | "right";
export type DrawerContext = {
    swipeDirection: DrawerSwipeDirection;
    swiping: boolean;
    swipeDismissed: boolean;
    movementX: number;
    movementY: number;
    progress: number;
    setPopup: (element: HTMLElement) => void;
};
export declare const drawer: import("solid-js").Context<Accessor<DrawerContext>>;
export type DrawerRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    swipeDirection?: DrawerSwipeDirection;
    swipeThreshold?: number;
    modal?: boolean;
    dismissible?: boolean;
    disablePointerDismissal?: boolean;
    children?: JSX.Element;
};
export declare function DrawerRoot(props: DrawerRootProps): JSX.Element;
export declare function DrawerTrigger(props: ButtonProps): JSX.Element;
export declare function drawerPopup(c: Accessor<DialogContext>, d: Accessor<DrawerContext>): Accessor<PartProps>;
export declare function DrawerPopup(props: DialogElementProps): JSX.Element;
export declare function DrawerContent(props: DivProps): JSX.Element;
export declare function DrawerTitle(props: HeadingProps): JSX.Element;
export declare function DrawerDescription(props: ParagraphProps): JSX.Element;
export declare function DrawerClose(props: ButtonProps): JSX.Element;
