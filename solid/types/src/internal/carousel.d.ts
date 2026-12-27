// Generated from src: change that.

// Generated from carousel.d.rx by scripts/gen-dts.mjs. Do not edit.
export type CarouselAlign = import("./impl/carousel.ts").CarouselAlign;
export type CarouselLayout = import("./impl/carousel.ts").CarouselLayout;
export type CarouselOptions = import("./impl/carousel.ts").CarouselOptions;
export declare function createCarousel(viewport: HTMLElement | undefined, options: CarouselOptions, onPage: (page: number) => void): CarouselLayout;
export declare function createRotation(root: HTMLElement | undefined, playing: boolean, interval: number, page: number, onTurn: () => void): boolean;
export declare function prefersReducedMotion(): boolean;
export declare function isFocusVisible(event: FocusEvent): boolean;
