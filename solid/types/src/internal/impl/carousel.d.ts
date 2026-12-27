// Generated from src: change that.

import { type Accessor } from "solid-js";
export type CarouselAlign = "start" | "center" | "end";
export type CarouselLayout = {
    slides: HTMLElement[];
    /** Each slide's page, from 1. */
    pageOf: number[];
    /** How far the page goes on after its first slide, where that slide snaps for all of it: in the middle. */
    reach: number[];
    pageCount: number;
};
export type CarouselOptions = {
    page: number;
    vertical: boolean;
    slidesPerPage: number | "auto";
    align: CarouselAlign;
};
export declare function prefersReducedMotion(): boolean;
/**
 * The slides and their pages. Scrolls to `page` when that changes, and calls `onPage` when a person scrolls to another:
 * an owner that doesn't take that page has the viewport scrolled back.
 */
export declare function createCarousel(viewport: Accessor<HTMLElement | undefined>, options: Accessor<CarouselOptions>, onPage: (page: number) => void): Accessor<CarouselLayout>;
/**
 * Calls `onTurn` every `interval` milliseconds while `playing`, from when `page` last changed. It waits while the pointer
 * is over `root`, the tab is hidden or `root` is out of view: returns whether one of those is so.
 */
export declare function createRotation(root: Accessor<HTMLElement | undefined>, playing: Accessor<boolean>, interval: Accessor<number>, page: Accessor<number>, onTurn: () => void): Accessor<boolean>;
/** Whether focus came by keyboard, or in a way that shows like it. */
export declare function isFocusVisible(event: FocusEvent): boolean;
