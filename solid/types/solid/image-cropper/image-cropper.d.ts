// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { ImageCrop, CropLimits, CropDrag, CropChanges, CropHandlePosition } from "../../src/internal/image-cropper.d.ts";
import { type ButtonProps, type DivProps, type ImageProps, type InputProps } from "../types.tsx";
export type ImageCropperContext = {
    crop: ImageCrop | undefined;
    limits: CropLimits | undefined;
    width: number;
    height: number;
    middleX: number;
    middleY: number;
    failed: boolean;
    isFrame: boolean;
    disabled: boolean;
    dragging: CropDrag | undefined;
    revision: number;
    changes: CropChanges;
    move: (event: PointerEvent) => void;
    selection: HTMLElement | undefined;
    getCropLabel: (crop: ImageCrop) => string;
    load: (width: number, height: number) => void;
    fail: () => void;
    setImage: (element: any) => void;
    setSelection: (element: any) => void;
};
export declare const imageCropper: import("solid-js").Context<Accessor<ImageCropperContext>>;
export type ImageCropperRootProps = {
    crop?: ImageCrop;
    defaultCrop?: ImageCrop;
    onCropChange?: (crop: ImageCrop) => void;
    onCropCommitted?: (crop: ImageCrop) => void;
    mode?: "box" | "frame";
    aspectRatio?: number;
    minWidth?: number;
    minHeight?: number;
    maxZoom?: number;
    disabled?: boolean;
    getCropLabel?: (crop: ImageCrop) => string;
} & DivProps;
export declare function ImageCropperRoot(props: ImageCropperRootProps): import("@solidjs/web").JSX.Element;
export declare function ImageCropperViewport(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function ImageCropperImage(props: ImageProps): import("@solidjs/web").JSX.Element;
export declare function ImageCropperSelection(props: DivProps): import("@solidjs/web").JSX.Element;
export type ImageCropperHandleProps = {
    position: CropHandlePosition;
} & DivProps;
export declare function ImageCropperHandle(props: ImageCropperHandleProps): import("@solidjs/web").JSX.Element;
export type ImageCropperZoomProps = Omit<InputProps, "value" | "min" | "max">;
export declare function ImageCropperZoom(props: ImageCropperZoomProps): import("@solidjs/web").JSX.Element;
export type ImageCropperRotateProps = {
    angle?: 90 | 180 | -90;
} & ButtonProps;
export declare function ImageCropperRotate(props: ImageCropperRotateProps): import("@solidjs/web").JSX.Element;
export type ImageCropperFlipProps = {
    direction?: "horizontal" | "vertical";
} & ButtonProps;
export declare function ImageCropperFlip(props: ImageCropperFlipProps): import("@solidjs/web").JSX.Element;
