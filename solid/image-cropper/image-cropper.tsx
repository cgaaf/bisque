// Generated from src/image-cropper/image-cropper.rx: change that.

// Choosing the part of an image to keep. In a box, a selection moves over the whole image and its handles resize it.
// In a frame, the selection stays still and the image is panned and zoomed under it, as for a profile picture.
//
// CSS lays it out from the crop: see `fitScale` in ../internal/impl/image-cropper.ts.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, withoutHandlers, createRef } from "../../src/internal/impl/props.ts";
import { createShownValue } from "../../src/internal/impl/shown-value.ts";
import { focusElement } from "../internal/dom.ts";
import {
  firstCrop,
  fitCrop,
  isRounding,
  shownSize,
  zoomOf,
  furthestZoom,
  zoomCrop,
  turnCrop,
  flipCrop,
  cropText,
  handleName,
  handleEdges,
  fitScale,
  placeAt,
  sizeStyle,
  createCropChanges,
} from "../../src/internal/impl/image-cropper.ts";
import type {
  ImageCrop,
  CropLimits,
  CropDrag,
  CropStep,
  CropChanges,
  CropHandlePosition,
} from "../../src/internal/image-cropper.d.ts";
import { type ButtonProps, type DivProps, type ImageProps, type InputProps } from "../types.tsx";

export type ImageCropperContext = {
  // The crop, once an image has loaded and unless the last one failed to.
  crop: ImageCrop | undefined;
  limits: CropLimits | undefined;
  // The size of the image as it shows, turned.
  width: number;
  height: number;
  // The point of it that shows in the viewport's middle.
  middleX: number;
  middleY: number;
  failed: boolean;
  isFrame: boolean;
  // While true nothing changes: it is disabled, or there is no crop yet.
  disabled: boolean;
  dragging: CropDrag | undefined;
  // Counts steps, those the owner refused too: the zoom input shows the zoom again after each.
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

export const imageCropper = createContext<Accessor<ImageCropperContext>>();

export type ImageCropperRootProps = {
  // The crop, in the image's own pixels, from the top left of the image as it shows.
  crop?: ImageCrop;
  // Default: in the middle, four fifths of the largest, or all of it in a frame.
  defaultCrop?: ImageCrop;
  // Every change, while dragging too, and what the crop is once an image has loaded.
  onCropChange?: (crop: ImageCrop) => void;
  // When a change is final: once a drag, a pinch or the wheel ends, and on each key and button press.
  onCropCommitted?: (crop: ImageCrop) => void;
  // "box" moves and resizes a selection over the image. "frame" pans and zooms the image under a still one.
  mode?: "box" | "frame";
  // Keeps the crop's width over its height, such as 1 or 16 / 9.
  aspectRatio?: number;
  // The smallest the crop gets, in the image's pixels. Default: 1.
  minWidth?: number;
  minHeight?: number;
  // How far it zooms. Default: 10.
  maxZoom?: number;
  disabled?: boolean;
  // What the crop is in words, for screen readers. Default: such as "300 by 200 pixels, at 50, 0".
  getCropLabel?: (crop: ImageCrop) => string;
} & DivProps;

export function ImageCropperRoot(props: ImageCropperRootProps) {
  const report = action(function* (next: ImageCrop): Generator<unknown, void, any> {
    if (props.onCropChange) {
      props.onCropChange(next);
    }
  });
  const step = action(function* (next: CropStep): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    setDragging(next.dragging);
    if (next.isNew) {
      setUncontrolled(next.crop);
      onFlush(() => {
        report(next.crop);
      });
    }
    if (next.isDone && props.onCropCommitted) {
      const commit = props.onCropCommitted;
      onFlush(() => {
        commit(next.crop);
      });
    }
  });
  const move = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (!isDisabled()) {
      changes.move(event);
    }
  });
  const load = action(function* (width: number, height: number): Generator<unknown, void, any> {
    if (size()) {
      setOld(current());
    }
    setSize({ width: width, height: height });
    setFailed(false);
    setDragging(undefined);
    changes.stop();
  });
  const fail = action(function* (): Generator<unknown, void, any> {
    setFailed(true);
  });
  const writeImage = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElement(next);
  });
  const writeSelection = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setSelectionSignal(next);
  });
  const [uncontrolled, setUncontrolled] = createSignal<ImageCrop | undefined>(
    untrack(() => props.defaultCrop),
  );
  // The crop given for the image before this one.
  const [old, setOld] = createSignal<ImageCrop | undefined>(undefined);
  const [size, setSize] = createSignal<{ width: number; height: number } | undefined>(undefined);
  const [failed, setFailed] = createSignal(false);
  const [dragging, setDragging] = createSignal<CropDrag | undefined>(undefined);
  const [revision, setRevision] = createSignal(0);
  const [element, setElement] = createSignal<HTMLElement | undefined>(undefined);
  const [selection, setSelectionSignal] = createSignal<HTMLElement | undefined>(undefined);
  const isFrame = createMemo(() => props.mode === "frame");
  const minWidth = createMemo(() => props.minWidth ?? 1);
  const minHeight = createMemo(() => props.minHeight ?? 1);
  const maxZoom = createMemo(() => props.maxZoom ?? 10);
  const current = createMemo(() => props.crop ?? uncontrolled());
  const given = createMemo(() => (current() !== undefined && current() !== old() ? current()! : undefined));
  const limits = createMemo<CropLimits | undefined>(() =>
    size()
      ? {
          width: size()!.width,
          height: size()!.height,
          aspectRatio: props.aspectRatio,
          minWidth: minWidth(),
          minHeight: minHeight(),
          maxZoom: maxZoom(),
        }
      : undefined,
  );
  // Always one that the image and the ratio allow.
  const crop = createMemo(() =>
    limits()
      ? given()
        ? fitCrop(given()!, limits()!)
        : firstCrop(limits()!, isFrame() ? 1 : 0.8)
      : undefined,
  );
  const shown = createMemo(() => (failed() ? undefined : crop()));
  const imageWidth = createMemo(() => (shown() && limits() ? shownSize(shown()!, limits()!).width : 0));
  const imageHeight = createMemo(() => (shown() && limits() ? shownSize(shown()!, limits()!).height : 0));
  const middleX = createMemo(() =>
    shown() && isFrame() ? shown()!.x + shown()!.width / 2 : imageWidth() / 2,
  );
  const middleY = createMemo(() =>
    shown() && isFrame() ? shown()!.y + shown()!.height / 2 : imageHeight() / 2,
  );
  const isDisabled = createMemo(() => (props.disabled ?? false) || shown() === undefined);
  const changes = createCropChanges(crop, limits, element, step);
  const setImage = createRef(writeImage);
  const setSelection = createRef(writeSelection);
  const getCropLabel = createMemo(() => props.getCropLabel ?? cropText);
  const own = createMemo(() => ({
    role: "group",
    "aria-disabled": props.disabled ? "true" : undefined,
    "data-mode": isFrame() ? "frame" : "box",
    "data-loading": size() === undefined && !failed() ? "" : undefined,
    "data-error": failed() ? "" : undefined,
    "data-disabled": props.disabled ? "" : undefined,
    "data-dragging": dragging() ? "" : undefined,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, [
        "crop",
        "defaultCrop",
        "onCropChange",
        "onCropCommitted",
        "mode",
        "aspectRatio",
        "minWidth",
        "minHeight",
        "maxZoom",
        "disabled",
        "getCropLabel",
      ]),
    ),
  );
  // The owner's crop is not what shows: an image has loaded, or the ratio changed. One rounded to whole pixels is.
  watch(
    () => [crop()] as const,
    ([$0]) => {
      const next = $0;
      if (
        next !== undefined &&
        limits() &&
        (given() === undefined || !isRounding(given()!, next, limits()!))
      ) {
        onFlush(() => {
          report(next);
        });
      }
    },
  );
  return (
    <ImageCropperProvider
      value={createMemo(() => ({
        crop: shown(),
        limits: limits(),
        width: imageWidth(),
        height: imageHeight(),
        middleX: middleX(),
        middleY: middleY(),
        failed: failed(),
        isFrame: isFrame(),
        disabled: isDisabled(),
        dragging: dragging(),
        revision: revision(),
        changes: changes,
        move: move,
        selection: selection(),
        getCropLabel: getCropLabel(),
        load: load,
        fail: fail,
        setImage: setImage,
        setSelection: setSelection,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </ImageCropperProvider>
  );
}

// The area the image shows in: all of it in a box, and as much as the frame leaves around the crop in a frame. Give it
// a size.
export function ImageCropperViewport(props: DivProps) {
  const press = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!c().isFrame || c().disabled || event.defaultPrevented) {
      return;
    }
    c().changes.grab(event, event.currentTarget, "image");
    focusElement(c().selection);
  });
  const turnWheel = action(function* (event: WheelEvent): Generator<unknown, void, any> {
    if (c().isFrame && !c().disabled && !event.defaultPrevented) {
      c().changes.wheel(event);
    }
  });
  const c = useContext(imageCropper);
  const crop = createMemo(() => c().crop);
  const isShown = createMemo(() => crop() !== undefined);
  const scale = createMemo(() =>
    crop()
      ? c().isFrame
        ? fitScale(crop()!.width, crop()!.height)
        : fitScale(c().width, c().height)
      : undefined,
  );
  const own = createMemo(() => ({
    "data-dragging": c().dragging ? "" : undefined,
    style: {
      position: "relative",
      overflow: "clip",
      "container-type": "size",
      "touch-action": c().isFrame ? "none" : undefined,
      "--image-cropper-scale": scale(),
      "--image-cropper-aspect-ratio": isShown() ? `${c().width} / ${c().height}` : undefined,
    },
    onPointerDown: press,
    onPointerMove: c().isFrame ? c().move : undefined,
    onLostPointerCapture: c().isFrame ? c().changes.release : undefined,
    onWheel: turnWheel,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The image: a native <img>, with your `src` and `alt`.
export function ImageCropperImage(props: ImageProps) {
  const loaded = action(function* (
    event: Event & { currentTarget: HTMLImageElement },
  ): Generator<unknown, void, any> {
    const element = event.currentTarget;
    c().load(element.naturalWidth, element.naturalHeight);
  });
  const c = useContext(imageCropper);
  const limits = createMemo(() => c().limits);
  const turned = createMemo(() => c().crop?.rotation ?? 0);
  const mirrored = createMemo(() => (c().crop?.flipped ? -1 : 1));
  const isShown = createMemo(() => c().crop !== undefined);
  const placed = createMemo(() =>
    isShown() && limits()
      ? {
          ...placeAt(c().width / 2 - c().middleX, c().height / 2 - c().middleY),
          ...sizeStyle(limits()!.width, limits()!.height),
          "max-width": "none",
          translate: "-50% -50%",
          transform: `scaleX(${mirrored()}) rotate(${turned()}deg)`,
        }
      : { visibility: c().failed ? undefined : "hidden" },
  );
  const own = createMemo(() => ({
    draggable: "false",
    style: placed(),
    ref: c().setImage,
    onLoad: loaded,
    onError: c().fail,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <img {...merged()} />;
}

// The crop. The arrow keys move it, plus and minus zoom, and R turns the image.
export function ImageCropperSelection(props: DivProps) {
  const press = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (c().isFrame || c().disabled || event.defaultPrevented) {
      return;
    }
    c().changes.grab(event, event.currentTarget, "selection");
    focusElement(event.currentTarget);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (!c().disabled) {
      c().changes.key(event, undefined);
    }
  });
  const c = useContext(imageCropper);
  const crop = createMemo(() => c().crop);
  const own = createMemo(() => ({
    role: "slider",
    tabIndex: c().disabled ? undefined : 0,
    hidden: crop() ? undefined : true,
    "aria-label": "Crop",
    "aria-disabled": c().disabled ? "true" : undefined,
    "aria-valuemin": 0,
    "aria-valuemax": crop() ? `${c().width - crop()!.width}` : undefined,
    "aria-valuenow": crop() ? `${crop()!.x}` : undefined,
    "aria-valuetext": crop() ? c().getCropLabel(crop()!) : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    "data-dragging": c().dragging ? "" : undefined,
    style: crop()
      ? {
          ...placeAt(crop()!.x - c().middleX, crop()!.y - c().middleY),
          ...sizeStyle(crop()!.width, crop()!.height),
          "box-sizing": "border-box",
          "touch-action": "none",
        }
      : undefined,
    ref: c().setSelection,
    onPointerDown: press,
    onPointerMove: c().move,
    onLostPointerCapture: c().changes.release,
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

export type ImageCropperHandleProps = {
  // The edge or corner it moves, by compass: "n" is the top edge, "se" the bottom right corner.
  position: CropHandlePosition;
} & DivProps;

// Moves an edge or a corner of the selection, with a drag or the arrow keys. It has a place only: give it a size, and
// center it there with `translate: -50% -50%`.
export function ImageCropperHandle(props: ImageCropperHandleProps) {
  const press = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (c().disabled || event.defaultPrevented) {
      return;
    }
    c().changes.grab(event, event.currentTarget, position());
    focusElement(event.currentTarget);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (!c().disabled) {
      c().changes.key(event, position());
    }
  });
  const c = useContext(imageCropper);
  const crop = createMemo(() => c().crop);
  const position = createMemo(() => props.position);
  const edges = createMemo(() => handleEdges(position()));
  const isAcross = createMemo(() => edges().x !== 0);
  const isShown = createMemo(() => crop() !== undefined && !c().isFrame);
  const own = createMemo(() => ({
    role: "slider",
    tabIndex: c().disabled ? undefined : 0,
    hidden: isShown() ? undefined : true,
    "aria-label": handleName(position()),
    "aria-orientation": isAcross() ? undefined : "vertical",
    "aria-disabled": c().disabled ? "true" : undefined,
    "aria-valuemin": 0,
    "aria-valuemax": isAcross() ? c().width : c().height,
    "aria-valuenow": crop() ? `${isAcross() ? crop()!.width : crop()!.height}` : undefined,
    "aria-valuetext": crop() ? c().getCropLabel(crop()!) : undefined,
    "data-position": position(),
    "data-disabled": c().disabled ? "" : undefined,
    "data-dragging": c().dragging === position() ? "" : undefined,
    style: crop()
      ? {
          ...placeAt(
            crop()!.x + (crop()!.width * (edges().x + 1)) / 2 - c().middleX,
            crop()!.y + (crop()!.height * (edges().y + 1)) / 2 - c().middleY,
          ),
          "touch-action": "none",
        }
      : undefined,
    onPointerDown: press,
    onPointerMove: c().move,
    onLostPointerCapture: c().changes.release,
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["position"])));
  return <div {...merged()}>{props.children}</div>;
}

export type ImageCropperZoomProps = Omit<InputProps, "value" | "min" | "max">;

// Zooms, from the largest crop to `maxZoom`: a native range input, in no form.
export function ImageCropperZoom(props: ImageCropperZoomProps) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    if (crop() && limits()) {
      c().changes.set(
        zoomCrop(crop()!, limits()!, event.currentTarget.valueAsNumber),
        event.type === "change",
      );
    }
  });
  const c = useContext(imageCropper);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  const crop = createMemo(() => c().crop);
  const limits = createMemo(() => c().limits);
  const zoom = createMemo(() => (crop() && limits() ? zoomOf(crop()!, limits()!) : 1));
  const furthest = createMemo(() => (crop() && limits() ? furthestZoom(crop()!, limits()!) : 1));
  createShownValue(
    element,
    createMemo(() => `${zoom()}`),
    createMemo(() => c().revision),
  );
  const own = createMemo(() => ({
    type: "range",
    form: "",
    min: 1,
    max: furthest(),
    step: 0.01,
    disabled: c().disabled ? true : undefined,
    "aria-label": "Zoom",
    "aria-valuetext": `${(zoom() * 100).toFixed(0)}%`,
    "data-disabled": c().disabled ? "" : undefined,
    ref: setElement,
    onInput: change,
    onChange: change,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

export type ImageCropperRotateProps = {
  // How far it turns the image, clockwise. Default: 90.
  angle?: 90 | 180 | -90;
} & ButtonProps;

// Turns the image, and the crop with it.
export function ImageCropperRotate(props: ImageCropperRotateProps) {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (c().crop && c().limits && !event.defaultPrevented) {
      c().changes.set(turnCrop(c().crop!, c().limits!, angle()), true);
    }
  });
  const c = useContext(imageCropper);
  const isDisabled = createMemo(() => c().disabled);
  const angle = createMemo(() => latest(() => props.angle) ?? 90);
  const own = createMemo(() => ({
    type: "button",
    disabled: isDisabled() ? true : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["angle"])));
  return <button {...merged()}>{props.children}</button>;
}

export type ImageCropperFlipProps = {
  // Left to right, or top to bottom. Default: "horizontal".
  direction?: "horizontal" | "vertical";
} & ButtonProps;

// Mirrors the image, and the crop with it.
export function ImageCropperFlip(props: ImageCropperFlipProps) {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (c().crop && c().limits && !event.defaultPrevented) {
      c().changes.set(flipCrop(c().crop!, c().limits!, direction()), true);
    }
  });
  const c = useContext(imageCropper);
  const isDisabled = createMemo(() => c().disabled);
  const direction = createMemo(() => latest(() => props.direction) ?? "horizontal");
  const own = createMemo(() => ({
    type: "button",
    disabled: isDisabled() ? true : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    "data-direction": direction(),
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["direction"])));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const ImageCropperProvider = imageCropper;
