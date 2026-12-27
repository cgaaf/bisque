// Generated from image-cropper.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/image-cropper.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type ImageCrop = import("./impl/crop.ts").ImageCrop;
export type CropLimits = import("./impl/crop.ts").CropLimits;
export type CropImageOptions = import("./impl/crop.ts").CropImageOptions;
export type CropHandlePosition = import("./impl/image-cropper.ts").CropHandlePosition;
export type CropDrag = import("./impl/image-cropper.ts").CropDrag;
export type CropStep = import("./impl/image-cropper.ts").CropStep;
export type CropChanges = import("./impl/image-cropper.ts").CropChanges;
export type Checked = [
  Conforms<Implementation["firstCrop"], (limits: CropLimits, part: number) => ImageCrop>,
  Conforms<Implementation["fitCrop"], (crop: ImageCrop, limits: CropLimits) => ImageCrop>,
  Conforms<Implementation["sameCrop"], (a: ImageCrop, b: ImageCrop) => boolean>,
  Conforms<Implementation["isRounding"], (given: ImageCrop, fitted: ImageCrop, limits: CropLimits) => boolean>,
  Conforms<Implementation["shownSize"], (crop: ImageCrop, image: { width: number; height: number }) => { width: number; height: number }>,
  Conforms<Implementation["zoomOf"], (crop: ImageCrop, limits: CropLimits) => number>,
  Conforms<Implementation["furthestZoom"], (crop: ImageCrop, limits: CropLimits) => number>,
  Conforms<Implementation["zoomCrop"], (crop: ImageCrop, limits: CropLimits, zoom: number) => ImageCrop>,
  Conforms<Implementation["turnCrop"], (crop: ImageCrop, limits: CropLimits, angle: 90 | 180 | -90) => ImageCrop>,
  Conforms<Implementation["flipCrop"], (crop: ImageCrop, limits: CropLimits, direction: "horizontal" | "vertical") => ImageCrop>,
  Conforms<Implementation["cropImage"], (source: string | HTMLImageElement, crop: ImageCrop, options: CropImageOptions) => Promise<Blob>>,
  Conforms<Implementation["cropText"], (crop: ImageCrop) => string>,
  Conforms<Implementation["handleName"], (position: CropHandlePosition) => string>,
  Conforms<Implementation["handleEdges"], (position: CropHandlePosition) => { x: number; y: number }>,
  Conforms<Implementation["fitScale"], (width: number, height: number) => string>,
  Conforms<Implementation["placeAt"], (x: number, y: number) => { position: string; left: string; top: string }>,
  Conforms<Implementation["sizeStyle"], (width: number, height: number) => { width: string; height: string }>,
  Conforms<Implementation["createCropChanges"], (crop: Accessor<ImageCrop | undefined>, limits: Accessor<CropLimits | undefined>, image: Accessor<HTMLElement | undefined>, onStep: (step: CropStep) => void) => CropChanges>,
];
