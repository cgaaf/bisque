// Generated from src: change that.

// Generated from image-cropper.d.rx by scripts/gen-dts.mjs. Do not edit.
export type ImageCrop = import("./impl/crop.ts").ImageCrop;
export type CropLimits = import("./impl/crop.ts").CropLimits;
export type CropImageOptions = import("./impl/crop.ts").CropImageOptions;
export type CropHandlePosition = import("./impl/image-cropper.ts").CropHandlePosition;
export type CropDrag = import("./impl/image-cropper.ts").CropDrag;
export type CropStep = import("./impl/image-cropper.ts").CropStep;
export type CropChanges = import("./impl/image-cropper.ts").CropChanges;
export declare function firstCrop(limits: CropLimits, part: number): ImageCrop;
export declare function fitCrop(crop: ImageCrop, limits: CropLimits): ImageCrop;
export declare function sameCrop(a: ImageCrop, b: ImageCrop): boolean;
export declare function isRounding(given: ImageCrop, fitted: ImageCrop, limits: CropLimits): boolean;
export declare function shownSize(crop: ImageCrop, image: { width: number; height: number }): { width: number; height: number };
export declare function zoomOf(crop: ImageCrop, limits: CropLimits): number;
export declare function furthestZoom(crop: ImageCrop, limits: CropLimits): number;
export declare function zoomCrop(crop: ImageCrop, limits: CropLimits, zoom: number): ImageCrop;
export declare function turnCrop(crop: ImageCrop, limits: CropLimits, angle: 90 | 180 | -90): ImageCrop;
export declare function flipCrop(crop: ImageCrop, limits: CropLimits, direction: "horizontal" | "vertical"): ImageCrop;
export declare function cropImage(source: string | HTMLImageElement, crop: ImageCrop, options: CropImageOptions): Promise<Blob>;
export declare function cropText(crop: ImageCrop): string;
export declare function handleName(position: CropHandlePosition): string;
export declare function handleEdges(position: CropHandlePosition): { x: number; y: number };
export declare function fitScale(width: number, height: number): string;
export declare function placeAt(x: number, y: number): { position: string; left: string; top: string };
export declare function sizeStyle(width: number, height: number): { width: string; height: string };
export declare function createCropChanges(crop: ImageCrop | undefined, limits: CropLimits | undefined, image: HTMLElement | undefined, onStep: (step: CropStep) => void): CropChanges;
