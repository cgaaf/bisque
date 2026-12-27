// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type CropEdges, type CropLimits, type ImageCrop } from "./crop.ts";
export { cropImage, firstCrop, fitCrop, flipCrop, furthestZoom, isRounding, sameCrop, shownSize, turnCrop, zoomCrop, zoomOf, } from "./crop.ts";
export type CropHandlePosition = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
/** What a drag holds: an edge or corner, the whole selection, or the image under it. */
export type CropDrag = CropHandlePosition | "selection" | "image";
export declare function handleEdges(position: CropHandlePosition): CropEdges;
export declare const handleName: (position: CropHandlePosition) => string;
/** What a crop is in words. */
export declare function cropText(crop: ImageCrop): string;
/** The scale at which all of what is `width` by `height` fits the viewport. */
export declare function fitScale(width: number, height: number): string;
/** Styles that put something so many pixels of the image right of and below the viewport's middle. */
export declare function placeAt(x: number, y: number): {
    position: string;
    left: string;
    top: string;
};
export declare function sizeStyle(width: number, height: number): {
    width: string;
    height: string;
};
/** One step of an interaction: a drag, a pinch, a turn of the wheel, a key or a press. */
export type CropStep = {
    crop: ImageCrop;
    /** Whether it changed the crop. */
    isNew: boolean;
    /** Whether it ended an interaction that changed it. */
    isDone: boolean;
    dragging: CropDrag | undefined;
};
export type CropChanges = {
    /** Changes the crop. `isDone` ends the interaction. */
    set: (next: ImageCrop, isDone: boolean) => void;
    grab: (event: PointerEvent, element: HTMLElement, drag: CropDrag) => void;
    move: (event: PointerEvent) => void;
    release: (event: PointerEvent) => void;
    wheel: (event: WheelEvent) => void;
    key: (event: KeyboardEvent, position: CropHandlePosition | undefined) => void;
    /** Forgets the interaction that is on: another image has loaded. */
    stop: () => void;
};
/** Turns what the user does into steps, and says which one ends an interaction. */
export declare function createCropChanges(crop: Accessor<ImageCrop | undefined>, limits: Accessor<CropLimits | undefined>, image: Accessor<HTMLElement | undefined>, onStep: (step: CropStep) => void): CropChanges;
