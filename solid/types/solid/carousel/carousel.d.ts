// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { CarouselAlign, CarouselLayout } from "../../src/internal/carousel.d.ts";
import { type ButtonProps, type DivProps } from "../types.tsx";
export type CarouselOrientation = "horizontal" | "vertical";
export type CarouselContext = {
    page: number;
    pageCount: number;
    layout: CarouselLayout;
    previous: number | undefined;
    next: number | undefined;
    orientation: CarouselOrientation;
    align: CarouselAlign;
    playing: boolean;
    paused: boolean;
    viewportId: string;
    getSlideLabel: (index: number, count: number) => string;
    goTo: (page: number) => void;
    setPlaying: (playing: boolean) => void;
    setViewport: (element: HTMLElement) => void;
};
export declare const carousel: import("solid-js").Context<Accessor<CarouselContext>>;
export type CarouselRootProps = {
    page?: number;
    defaultPage?: number;
    onPageChange?: (page: number) => void;
    slidesPerPage?: number | "auto";
    align?: CarouselAlign;
    loop?: boolean;
    playing?: boolean;
    defaultPlaying?: boolean;
    onPlayingChange?: (playing: boolean) => void;
    interval?: number;
    orientation?: CarouselOrientation;
    getSlideLabel?: (index: number, count: number) => string;
} & DivProps;
export declare function CarouselRoot(props: CarouselRootProps): import("@solidjs/web").JSX.Element;
export declare function CarouselViewport(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CarouselItem(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CarouselPrevious(props: ButtonProps): import("@solidjs/web").JSX.Element;
export declare function CarouselNext(props: ButtonProps): import("@solidjs/web").JSX.Element;
export type CarouselIndicatorProps = {
    page: number;
} & ButtonProps;
export declare function CarouselIndicator(props: CarouselIndicatorProps): import("@solidjs/web").JSX.Element;
export type CarouselStatusProps = {
    format?: (page: number, pageCount: number) => string;
} & Omit<DivProps, "children">;
export declare function CarouselStatus(props: CarouselStatusProps): import("@solidjs/web").JSX.Element;
export declare function CarouselPlayToggle(props: ButtonProps): import("@solidjs/web").JSX.Element;
