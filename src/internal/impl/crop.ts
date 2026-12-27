// What a crop of an image is, and how it moves, resizes, zooms and turns. No DOM, but for `cropImage` at the end.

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
export type CropEdges = { x: -1 | 0 | 1; y: -1 | 0 | 1 };
export type CropPoint = { x: number; y: number };
export type CropQuarterTurn = 90 | 180 | -90;

const ALMOST = 1e-6;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** The size of the image as it shows, turned. */
export function shownSize(
  crop: ImageCrop,
  image: { width: number; height: number },
): { width: number; height: number } {
  const { width, height } = image;
  return (crop.rotation ?? 0) % 180 === 0 ? { width, height } : { width: height, height: width };
}

export function sameCrop(a: ImageCrop, b: ImageCrop, by: number = ALMOST): boolean {
  return (
    (a.rotation ?? 0) === (b.rotation ?? 0) &&
    (a.flipped ?? false) === (b.flipped ?? false) &&
    (["x", "y", "width", "height"] as const).every((side) => Math.abs(a[side] - b[side]) < by)
  );
}

/** The crop nearest to `crop` that the limits allow, about the same middle: itself when they allow it. */
export function fitCrop(crop: ImageCrop, limits: CropLimits): ImageCrop {
  const image = shownSize(crop, limits);
  const { aspectRatio, minWidth, minHeight } = limits;
  let { width, height } = crop;
  if (aspectRatio === undefined) {
    width = Math.min(Math.max(width, minWidth), image.width);
    height = Math.min(Math.max(height, minHeight), image.height);
  } else {
    // As large an area as it had, so that turning it all the way round ends where it began.
    width = Math.sqrt(width * height * aspectRatio);
    width = Math.max(width, minWidth, minHeight * aspectRatio);
    width = Math.min(width, image.width, image.height * aspectRatio);
    height = width / aspectRatio;
  }
  const x = clamp(crop.x + (crop.width - width) / 2, 0, image.width - width);
  const y = clamp(crop.y + (crop.height - height) / 2, 0, image.height - height);
  const next = { x, y, width, height, rotation: crop.rotation ?? 0, flipped: crop.flipped ?? false };
  return crop.rotation !== undefined && crop.flipped !== undefined && sameCrop(next, crop) ? crop : next;
}

/** Whether `fitted` is `given` but for the whole pixels it was rounded to, which rarely have the exact ratio. */
export function isRounding(given: ImageCrop, fitted: ImageCrop, limits: CropLimits): boolean {
  const { aspectRatio: ratio } = limits;
  // Half a pixel of the height is more of the width where that is longer.
  return sameCrop(given, fitted, 1 + ALMOST + (ratio === undefined ? 0 : Math.max(ratio, 1 / ratio) / 4));
}

/** The crop to start with: in the middle, at `part` of the largest. */
export function firstCrop(limits: CropLimits, part: number): ImageCrop {
  const { aspectRatio, height } = limits;
  const width = aspectRatio === undefined ? limits.width : Math.min(limits.width, height * aspectRatio);
  const size = {
    width: width * part,
    height: (aspectRatio === undefined ? height : width / aspectRatio) * part,
  };
  return fitCrop({ x: (limits.width - size.width) / 2, y: (height - size.height) / 2, ...size }, limits);
}

export function moveCrop(crop: ImageCrop, limits: CropLimits, by: CropPoint): ImageCrop {
  return fitCrop({ ...crop, x: crop.x + by.x, y: crop.y + by.y }, limits);
}

/** Moves some edges of the crop. The opposite ones stay where they are, and with a ratio, so does the middle of others. */
export function resizeCrop(crop: ImageCrop, limits: CropLimits, edges: CropEdges, by: CropPoint): ImageCrop {
  const image = shownSize(crop, limits);
  const { aspectRatio: ratio, minWidth, minHeight } = limits;
  const across = axis(crop.x, crop.width, image.width, edges.x);
  const down = axis(crop.y, crop.height, image.height, edges.y);
  let width = crop.width + by.x * edges.x;
  let height = crop.height + by.y * edges.y;
  if (ratio === undefined) {
    if (edges.x !== 0) width = clamp(width, Math.min(minWidth, across.room), across.room);
    if (edges.y !== 0) height = clamp(height, Math.min(minHeight, down.room), down.room);
  } else {
    // A corner follows the pointer along the diagonal.
    if (edges.x === 0) width = height * ratio;
    else if (edges.y !== 0) width = (width + height * ratio) / 2;
    const room = Math.min(across.room, down.room * ratio);
    width = clamp(width, Math.min(room, Math.max(minWidth, minHeight * ratio)), room);
    height = width / ratio;
  }
  return fitCrop({ ...crop, x: across.start(width), y: down.start(height), width, height }, limits);
}

/** How large the crop can get along an axis on which `edge` moves, and where it then starts. */
function axis(start: number, size: number, image: number, edge: -1 | 0 | 1) {
  const end = start + size;
  if (edge > 0) return { room: image - start, start: () => start };
  if (edge < 0) return { room: end, start: (next: number) => end - next };
  const middle = start + size / 2;
  return { room: 2 * Math.min(middle, image - middle), start: (next: number) => middle - next / 2 };
}

/** How far the crop magnifies the image: 1 when it is as large as it can be in its shape. */
export function zoomOf(crop: ImageCrop, limits: CropLimits): number {
  const image = shownSize(crop, limits);
  return Math.min(image.width / crop.width, image.height / crop.height);
}

/** The furthest that the crop zooms. */
export function furthestZoom(crop: ImageCrop, limits: CropLimits): number {
  const zoom = zoomOf(crop, limits);
  const { minWidth, minHeight, maxZoom } = limits;
  return Math.max(1, Math.min(maxZoom, (crop.width * zoom) / minWidth, (crop.height * zoom) / minHeight));
}

/**
 * Zooms, and keeps the point `at` of the image where it is in the crop. Default: its middle. `by` then moves the image
 * under the crop, in pixels of the image as large as it was.
 */
export function zoomCrop(
  crop: ImageCrop,
  limits: CropLimits,
  zoom: number,
  at: CropPoint = { x: crop.x + crop.width / 2, y: crop.y + crop.height / 2 },
  by: CropPoint = { x: 0, y: 0 },
): ImageCrop {
  const now = zoomOf(crop, limits);
  const part = now / clamp(zoom, 1, Math.max(now, furthestZoom(crop, limits)));
  return fitCrop(
    {
      ...crop,
      x: at.x - (at.x - crop.x + by.x) * part,
      y: at.y - (at.y - crop.y + by.y) * part,
      width: crop.width * part,
      height: crop.height * part,
    },
    limits,
  );
}

/** Turns the image and the crop with it. */
export function turnCrop(crop: ImageCrop, limits: CropLimits, angle: CropQuarterTurn): ImageCrop {
  let { x, y, width, height } = crop;
  let image = shownSize(crop, limits);
  for (let turned = 0; turned < (angle + 360) % 360; turned += 90) {
    [x, y, width, height] = [image.height - y - height, x, height, width];
    image = { width: image.height, height: image.width };
  }
  // A mirrored image turns the other way before it is mirrored.
  const rotation = turnedBy(crop, crop.flipped === true ? -angle : angle);
  return fitCrop({ x, y, width, height, rotation, flipped: crop.flipped ?? false }, limits);
}

/** Mirrors the image, left to right or top to bottom, and the crop with it. */
export function flipCrop(
  crop: ImageCrop,
  limits: CropLimits,
  direction: "horizontal" | "vertical",
): ImageCrop {
  const image = shownSize(crop, limits);
  const flipped = crop.flipped !== true;
  // Top to bottom is left to right and half a turn.
  return direction === "horizontal"
    ? fitCrop({ ...crop, x: image.width - crop.x - crop.width, flipped }, limits)
    : fitCrop(
        { ...crop, y: image.height - crop.y - crop.height, rotation: turnedBy(crop, 180), flipped },
        limits,
      );
}

function turnedBy(crop: ImageCrop, angle: number): 0 | 90 | 180 | 270 {
  return (((crop.rotation ?? 0) + angle + 360) % 360) as 0 | 90 | 180 | 270;
}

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
export async function cropImage(
  source: string | HTMLImageElement,
  given: ImageCrop,
  options: CropImageOptions = {},
): Promise<Blob> {
  let image = source;
  if (typeof image === "string") {
    image = new Image();
    // Without it, an image from another origin can be drawn but not read back.
    image.crossOrigin = "anonymous";
    image.src = source as string;
    await image.decode();
  }
  const { naturalWidth, naturalHeight } = image;
  // One that was rounded may be a little outside.
  const crop = fitCrop(given, {
    width: naturalWidth,
    height: naturalHeight,
    aspectRatio: undefined,
    minWidth: 1,
    minHeight: 1,
    maxZoom: 1,
  });
  const width = Math.max(1, Math.round(options.width ?? crop.width));
  const height = Math.max(1, Math.round((width * crop.height) / crop.width));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d")!;
  if (options.round === true) {
    context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
    context.clip();
  }
  context.imageSmoothingQuality = "high";
  context.scale(width / crop.width, height / crop.height);
  const shown = shownSize(crop, { width: naturalWidth, height: naturalHeight });
  context.translate(shown.width / 2 - crop.x, shown.height / 2 - crop.y);
  if (crop.flipped === true) context.scale(-1, 1);
  context.rotate(((crop.rotation ?? 0) * Math.PI) / 180);
  context.drawImage(image, -naturalWidth / 2, -naturalHeight / 2);
  return canvas.convertToBlob({ type: options.type, quality: options.quality });
}
