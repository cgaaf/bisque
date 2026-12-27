// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type ScrollAreaOrientation = "vertical" | "horizontal";
export type ScrollAreaContext = {
    top: number;
    left: number;
    maxTop: number;
    maxLeft: number;
    scrollingX: boolean;
    scrollingY: boolean;
    hovering: boolean;
    hasOverflowX: boolean;
    hasOverflowY: boolean;
    overflowXStart: boolean;
    overflowXEnd: boolean;
    overflowYStart: boolean;
    overflowYEnd: boolean;
    trackX: number;
    trackY: number;
    thumbWidth: number;
    thumbHeight: number;
    thumbX: number;
    thumbY: number;
    cornerWidth: number;
    cornerHeight: number;
    viewport: HTMLElement | undefined;
    setViewport: (element: HTMLElement) => void;
    setScrollbarY: (element: HTMLElement) => void;
    setScrollbarX: (element: HTMLElement) => void;
};
export declare const scrollArea: import("solid-js").Context<Accessor<ScrollAreaContext>>;
export type ScrollAreaRootProps = {
    overflowEdgeThreshold?: number;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function ScrollAreaRoot(props: ScrollAreaRootProps): JSX.Element;
export declare function scrollAreaViewport(c: Accessor<ScrollAreaContext>): Accessor<PartProps>;
export declare function ScrollAreaViewport(props: DivProps): JSX.Element;
export declare function ScrollAreaContent(props: DivProps): JSX.Element;
export type ScrollAreaScrollbarContext = {
    orientation: ScrollAreaOrientation;
};
export declare const scrollAreaScrollbarOptions: import("solid-js").Context<Accessor<ScrollAreaScrollbarContext>>;
export type ScrollAreaScrollbarProps = {
    orientation?: ScrollAreaOrientation;
    keepMounted?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function scrollAreaScrollbar(c: Accessor<ScrollAreaContext>, orientation: Accessor<ScrollAreaOrientation>): Accessor<PartProps>;
export declare function ScrollAreaScrollbar(props: ScrollAreaScrollbarProps): JSX.Element;
export declare function scrollAreaThumb(c: Accessor<ScrollAreaContext>, orientation: Accessor<ScrollAreaOrientation>): Accessor<PartProps>;
export declare function ScrollAreaThumb(props: DivProps): JSX.Element;
export declare function ScrollAreaCorner(props: DivProps): JSX.Element;
