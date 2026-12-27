// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ButtonProps, type HeadingProps, type ParagraphProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ToastManager = import("../../src/internal/impl/toast.ts").ToastManager;
export type ToastOptions = import("../../src/internal/impl/toast.ts").ToastOptions;
export type ToastRecord = import("../../src/internal/impl/toast.ts").ToastRecord;
export type ToastObject = import("../../src/internal/impl/toast.ts").PlacedToast;
export type SwipeDirection = "up" | "down" | "left" | "right";
export type ToastContext = {
    toasts: ToastObject[];
    manager: ToastManager;
    timeout: number;
    expanded: boolean;
    focused: boolean;
    paused: boolean;
    viewport: HTMLElement | undefined;
    setViewport: (element: HTMLElement) => void;
    setHovering: (hovering: boolean) => void;
    setFocused: (focused: boolean) => void;
    setHeight: (id: string, height: number) => void;
    close: (id: string | undefined) => void;
    remove: (id: string) => void;
};
export declare const toast: import("solid-js").Context<Accessor<ToastContext>>;
export type ToastProviderProps = {
    timeout?: number;
    limit?: number;
    toastManager?: ToastManager;
    children?: JSX.Element;
};
export declare function ToastProvider(props: ToastProviderProps): JSX.Element;
export declare function toastViewport(c: Accessor<ToastContext>): Accessor<PartProps>;
export declare function ToastViewport(props: DivProps): JSX.Element;
export type ToastRootContext = {
    toast: ToastObject;
    expanded: boolean;
    titleId: string | undefined;
    descriptionId: string | undefined;
    setTitleId: (id: string | undefined) => void;
    setDescriptionId: (id: string | undefined) => void;
    close: () => void;
};
export declare const toastRoot: import("solid-js").Context<Accessor<ToastRootContext>>;
export type ToastRootProps = {
    toast: ToastObject;
    swipeDirection?: SwipeDirection | SwipeDirection[];
    swipeThreshold?: number;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ToastRoot(props: ToastRootProps): JSX.Element;
export declare function ToastContent(props: DivProps): JSX.Element;
export declare function ToastTitle(props: HeadingProps): JSX.Element;
export declare function ToastDescription(props: ParagraphProps): JSX.Element;
export declare function ToastAction(props: ButtonProps): JSX.Element;
export declare function toastClose(r: Accessor<ToastRootContext>): Accessor<PartProps>;
export declare function ToastClose(props: ButtonProps): JSX.Element;
