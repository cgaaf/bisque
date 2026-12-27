// Generated from src: change that.

/** The part of an image to keep, in its own pixels, from the top left of the image as it shows, turned and mirrored. */
export type ImageCrop = {
    x: number;
    y: number;
    width: number;
    height: number;
    /** How far the image is turned clockwise. Default: 0. */
    rotation?: 0 | 90 | 180 | 270;
    /** Whether the image is mirrored left to right, after it is turned. Default: false. */
    flipped?: boolean;
};
/** The image, and what a crop of it can be. */
export type CropLimits = {
    width: number;
    height: number;
    aspectRatio: number | undefined;
    minWidth: number;
    minHeight: number;
    maxZoom: number;
};
/** Which edges move, across and down: -1 is left or top, 1 is right or bottom, 0 is neither. */
export type CropEdges = {
    x: -1 | 0 | 1;
    y: -1 | 0 | 1;
};
export type CropPoint = {
    x: number;
    y: number;
};
export type CropQuarterTurn = 90 | 180 | -90;
/** The size of the image as it shows, turned. */
export declare function shownSize(crop: ImageCrop, image: {
    width: number;
    height: number;
}): {
    width: number;
    height: number;
};
export declare function sameCrop(a: ImageCrop, b: ImageCrop, by?: number): boolean;
/** The crop nearest to `crop` that the limits allow, about the same middle: itself when they allow it. */
export declare function fitCrop(crop: ImageCrop, limits: CropLimits): ImageCrop;
/** Whether `fitted` is `given` but for the whole pixels it was rounded to, which rarely have the exact ratio. */
export declare function isRounding(given: ImageCrop, fitted: ImageCrop, limits: CropLimits): boolean;
/** The crop to start with: in the middle, at `part` of the largest. */
export declare function firstCrop(limits: CropLimits, part: number): ImageCrop;
export declare function moveCrop(crop: ImageCrop, limits: CropLimits, by: CropPoint): ImageCrop;
/** Moves some edges of the crop. The opposite ones stay where they are, and with a ratio, so does the middle of others. */
export declare function resizeCrop(crop: ImageCrop, limits: CropLimits, edges: CropEdges, by: CropPoint): ImageCrop;
/** How far the crop magnifies the image: 1 when it is as large as it can be in its shape. */
export declare function zoomOf(crop: ImageCrop, limits: CropLimits): number;
/** The furthest that the crop zooms. */
export declare function furthestZoom(crop: ImageCrop, limits: CropLimits): number;
/**
 * Zooms, and keeps the point `at` of the image where it is in the crop. Default: its middle. `by` then moves the image
 * under the crop, in pixels of the image as large as it was.
 */
export declare function zoomCrop(crop: ImageCrop, limits: CropLimits, zoom: number, at?: CropPoint, by?: CropPoint): ImageCrop;
/** Turns the image and the crop with it. */
export declare function turnCrop(crop: ImageCrop, limits: CropLimits, angle: CropQuarterTurn): ImageCrop;
/** Mirrors the image, left to right or top to bottom, and the crop with it. */
export declare function flipCrop(crop: ImageCrop, limits: CropLimits, direction: "horizontal" | "vertical"): ImageCrop;
export type CropImageOptions = {
    /** How wide the new image is, in pixels. Default: as wide as the crop. */
    width?: number;
    /** Its format, such as "image/webp". Default: "image/png". */
    type?: string;
    /** From 0 to 1, for a format that loses detail. */
    quality?: number;
    /** Leaves the corners outside the largest ellipse clear. */
    round?: boolean;
};
/** Makes a new image from the crop of `source`, an image or its URL. */
export declare function cropImage(source: string | HTMLImageElement, given: ImageCrop, options?: CropImageOptions): Promise<Blob>;
