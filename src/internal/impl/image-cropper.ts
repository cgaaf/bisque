// ImageCropper's parts at the DOM: where CSS puts them, and the drags, pinches, wheel and keys that change the crop.
// What a crop is, is in ./crop.ts. `../image-cropper.d.rx` declares how `.rx` may call both.
import { onCleanup, type Accessor } from "solid-js";
import {
  moveCrop,
  resizeCrop,
  sameCrop,
  shownSize,
  turnCrop,
  zoomCrop,
  zoomOf,
  type CropEdges,
  type CropLimits,
  type CropPoint,
  type ImageCrop,
} from "./crop.ts";

export {
  cropImage,
  firstCrop,
  fitCrop,
  flipCrop,
  furthestZoom,
  isRounding,
  sameCrop,
  shownSize,
  turnCrop,
  zoomCrop,
  zoomOf,
} from "./crop.ts";

export type CropHandlePosition = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
/** What a drag holds: an edge or corner, the whole selection, or the image under it. */
export type CropDrag = CropHandlePosition | "selection" | "image";

export function handleEdges(position: CropHandlePosition): CropEdges {
  return {
    x: position.includes("w") ? -1 : position.includes("e") ? 1 : 0,
    y: position.includes("n") ? -1 : position.includes("s") ? 1 : 0,
  };
}

const HANDLE_NAMES: Record<CropHandlePosition, string> = {
  n: "Top edge",
  ne: "Top right corner",
  e: "Right edge",
  se: "Bottom right corner",
  s: "Bottom edge",
  sw: "Bottom left corner",
  w: "Left edge",
  nw: "Top left corner",
};
export const handleName = (position: CropHandlePosition): string => HANDLE_NAMES[position];

/** What a crop is in words. */
export function cropText(crop: ImageCrop): string {
  const [x, y, width, height] = [crop.x, crop.y, crop.width, crop.height].map(Math.round);
  return `${width} by ${height} pixels, at ${x}, ${y}`;
}

// CSS does the layout, so nothing measures the viewport: a pixel of the image is `--image-cropper-scale`, which each
// part reads as a length of the viewport it is in, and the viewport's middle shows the middle of the image or, in a
// frame, of the crop.

/** The scale at which all of what is `width` by `height` fits the viewport. */
export function fitScale(width: number, height: number): string {
  return `min(100cqw / ${width}, 100cqh / ${height})`;
}

const length = (pixels: number) => `calc(${pixels} * var(--image-cropper-scale))`;

/** Styles that put something so many pixels of the image right of and below the viewport's middle. */
export function placeAt(x: number, y: number): { position: string; left: string; top: string } {
  return {
    position: "absolute",
    left: `calc(50% + ${x} * var(--image-cropper-scale))`,
    top: `calc(50% + ${y} * var(--image-cropper-scale))`,
  };
}

export function sizeStyle(width: number, height: number): { width: string; height: string } {
  return { width: length(width), height: length(height) };
}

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

type Hold = {
  element: HTMLElement;
  drag: CropDrag;
  pointers: Map<number, CropPoint>;
  // What was there when a pointer last joined or left: each move counts from it.
  base: { crop: ImageCrop; from: CropPoint; spread: number; scale: number; at: CropPoint };
};

// How long the wheel rests, in milliseconds, before its turn is over.
const WHEEL_PAUSE = 250;

/** The middle of the pointers, and how far they are from it. */
function middleOf(pointers: CropPoint[]): CropPoint & { spread: number } {
  const x = pointers.reduce((sum, point) => sum + point.x, 0) / pointers.length;
  const y = pointers.reduce((sum, point) => sum + point.y, 0) / pointers.length;
  return { x, y, spread: Math.hypot(pointers[0].x - x, pointers[0].y - y) };
}

/** Turns what the user does into steps, and says which one ends an interaction. */
export function createCropChanges(
  crop: Accessor<ImageCrop | undefined>,
  limits: Accessor<CropLimits | undefined>,
  image: Accessor<HTMLElement | undefined>,
  onStep: (step: CropStep) => void,
): CropChanges {
  // The crop when the interaction began, and after its last step.
  let first: ImageCrop | undefined;
  let last: ImageCrop | undefined;
  let hold: Hold | undefined;
  let pause: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(pause));

  const stop = () => {
    clearTimeout(pause);
    pause = undefined;
    first = last = hold = undefined;
  };
  const set = (next: ImageCrop, isDone: boolean) => {
    const begun = first ?? crop();
    if (!begun) return;
    const isNew = !sameCrop(next, last ?? begun);
    first = isDone ? undefined : begun;
    last = isDone ? undefined : next;
    onStep({
      crop: next,
      isNew,
      isDone: isDone && !sameCrop(next, begun),
      dragging: isDone ? undefined : hold?.drag,
    });
  };
  const finish = () => {
    const ended = last;
    clearTimeout(pause);
    pause = hold = undefined;
    if (ended) set(ended, true);
  };

  /** A point of the screen on the image, and how large one of the image's pixels shows. */
  const onImage = (now: ImageCrop, { x, y }: CropPoint) => {
    const { left, top, width } = image()!.getBoundingClientRect();
    const scale = width / shownSize(now, limits()!).width;
    return { scale, at: { x: (x - left) / scale, y: (y - top) / scale } };
  };
  const baseOf = (pointers: Map<number, CropPoint>): Hold["base"] => {
    const now = crop()!;
    const from = middleOf([...pointers.values()]);
    return { crop: now, from, spread: from.spread, ...onImage(now, from) };
  };

  return {
    set,
    stop,
    grab(event, element, drag) {
      // A second finger only joins one that is on the image, to pinch it.
      const joins = hold?.drag === "image" && drag === "image";
      if (event.button !== 0 || (hold && !joins)) return;
      // The press would drag the image, or move focus off the selection.
      event.preventDefault();
      element.setPointerCapture(event.pointerId);
      if (!joins) finish();
      const point = { x: event.clientX, y: event.clientY };
      const pointers = new Map(hold?.pointers).set(event.pointerId, point);
      hold = { element, drag, pointers, base: baseOf(pointers) };
      set(hold.base.crop, false);
    },
    move(event) {
      if (!hold?.pointers.has(event.pointerId)) return;
      hold.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const { drag, pointers, base } = hold;
      const to = middleOf([...pointers.values()]);
      const by = { x: (to.x - base.from.x) / base.scale, y: (to.y - base.from.y) / base.scale };
      const now = limits()!;
      if (drag === "image") {
        const spread = pointers.size > 1 ? to.spread / base.spread : 1;
        set(zoomCrop(base.crop, now, zoomOf(base.crop, now) * spread, base.at, by), false);
      } else if (drag === "selection") {
        set(moveCrop(base.crop, now, by), false);
      } else {
        // Shift keeps the shape it had.
        const kept = event.shiftKey ? base.crop.width / base.crop.height : undefined;
        const aspectRatio = now.aspectRatio ?? kept;
        set(resizeCrop(base.crop, { ...now, aspectRatio }, handleEdges(drag), by), false);
      }
    },
    release(event) {
      if (!hold?.pointers.delete(event.pointerId)) return;
      if (hold.pointers.size === 0) finish();
      else hold.base = baseOf(hold.pointers);
    },
    wheel(event) {
      event.preventDefault();
      const now = crop();
      if (!now || hold) return;
      // A trackpad's pinch comes as a wheel with Ctrl, in smaller steps. Firefox can count in lines.
      const turned = event.deltaY * (event.deltaMode === 1 ? 16 : 1) * (event.ctrlKey ? 0.01 : 0.002);
      const { at } = onImage(now, { x: event.clientX, y: event.clientY });
      set(zoomCrop(now, limits()!, zoomOf(now, limits()!) * Math.exp(-turned), at), false);
      clearTimeout(pause);
      pause = setTimeout(finish, WHEEL_PAUSE);
    },
    key(event, position) {
      const now = crop();
      if (!now || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") {
        // Puts back what a drag did.
        if (!hold || !first) return;
        event.preventDefault();
        const { element, pointers } = hold;
        const before = first;
        hold = undefined;
        for (const id of pointers.keys()) element.releasePointerCapture(id);
        set(before, false);
        stop();
        return;
      }
      const next = keyed(event, now, limits()!, position, () => onImage(now, { x: 0, y: 0 }).scale);
      if (!next) return;
      event.preventDefault();
      set(next, true);
    },
  };
}

const ARROWS: Record<string, CropPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** The crop after a key: undefined when the key does nothing. */
function keyed(
  event: KeyboardEvent,
  crop: ImageCrop,
  limits: CropLimits,
  position: CropHandlePosition | undefined,
  scale: () => number,
): ImageCrop | undefined {
  const { key, shiftKey } = event;
  if (key === "+" || key === "=") return zoomCrop(crop, limits, zoomOf(crop, limits) * 1.1);
  if (key === "-" || key === "_") return zoomCrop(crop, limits, zoomOf(crop, limits) / 1.1);
  if (key.toLowerCase() === "r") return turnCrop(crop, limits, shiftKey ? -90 : 90);
  if (!(key in ARROWS)) return undefined;
  // A pixel of the screen, unless the image's own are larger.
  const step = Math.max(1, 1 / scale()) * (shiftKey ? 10 : 1);
  const by = { x: ARROWS[key].x * step, y: ARROWS[key].y * step };
  if (position === undefined) return moveCrop(crop, limits, by);
  const edges = handleEdges(position);
  const ratio = limits.aspectRatio;
  if (ratio === undefined || edges.x === 0 || edges.y === 0) return resizeCrop(crop, limits, edges, by);
  // With a ratio a corner goes along the diagonal, as far as the key says in its own direction.
  const wider = by.x * edges.x + by.y * edges.y * ratio;
  return resizeCrop(crop, limits, edges, { x: wider * edges.x, y: (wider / ratio) * edges.y });
}
