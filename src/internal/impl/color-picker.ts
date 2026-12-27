// ColorPicker's parts at the DOM: a press in the area, the canvas and the eye dropper. What a
// color is, is in ./color.ts. `../color-picker.d.rx` declares how `.rx` may call both.
import { createEffect, createMemo, type Accessor } from "solid-js";
import {
  channelRange,
  paintArea,
  withChannel,
  type Color,
  type ColorChannel,
  type ColorGamut,
} from "./color.ts";

export {
  areaGradient,
  channelGradient,
  channelName,
  channelRange,
  channelText,
  channelValue,
  defaultChannel,
  intoGamut,
  isInGamut,
  readColor,
  readColorOrBlack,
  sameColor,
  valueOf,
  withChannel,
} from "./color.ts";

/** Follows the pointer from a press on `area`, unless the picker is disabled (a `<fieldset>` does that too). */
export function startDrag(event: PointerEvent, area: HTMLElement): boolean {
  const input = area.querySelector("input");
  if (event.button !== 0 || !event.isPrimary || input?.matches(":disabled")) return false;
  area.setPointerCapture(event.pointerId);
  // The press would move focus to what it is on.
  event.preventDefault();
  input?.focus({ preventScroll: true });
  return true;
}

/** Calls `onRelease` once a press on `input` has ended, after the `change` it may have fired. */
export function createRelease(input: Accessor<HTMLInputElement | undefined>, onRelease: () => void): void {
  createEffect(
    () => input(),
    (element) => {
      if (!element) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      let pressed: number | undefined;
      const release = (event: PointerEvent) => {
        if (event.pointerId !== pressed) return;
        pressed = undefined;
        setTimeout(() => {
          if (!signal.aborted) onRelease();
        });
      };
      element.addEventListener("pointerdown", ({ pointerId }) => void (pressed = pointerId), { signal });
      // On the window: an input that was disabled during the press hears nothing.
      window.addEventListener("pointerup", release, { signal });
      window.addEventListener("pointercancel", release, { signal });
      return () => listeners.abort();
    },
  );
}

const within = (part: number) => Math.min(1, Math.max(0, part));

/** Where a dragging pointer is in `area`, from 0 to 1 across and up. Undefined when it isn't dragging. */
export function dragPoint(event: PointerEvent, area: HTMLElement): { x: number; y: number } | undefined {
  if (!area.hasPointerCapture(event.pointerId)) return undefined;
  const { left, bottom, width, height } = area.getBoundingClientRect();
  return { x: within((event.clientX - left) / width), y: within((bottom - event.clientY) / height) };
}

/** Which channel a key moves on the area, and by how much. */
export function areaKey(
  event: KeyboardEvent,
  x: ColorChannel,
  y: ColorChannel,
): { channel: ColorChannel; by: number } | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) return undefined;
  const [across, up] = [channelRange(x).max, channelRange(y).max];
  const step = event.shiftKey ? 0.1 : 0.01;
  switch (event.key) {
    case "ArrowLeft":
      return { channel: x, by: -step * across };
    case "ArrowRight":
      return { channel: x, by: step * across };
    case "Home":
      return { channel: x, by: -across };
    case "End":
      return { channel: x, by: across };
    case "ArrowDown":
      return { channel: y, by: -step * up };
    case "ArrowUp":
      return { channel: y, by: step * up };
    case "PageDown":
      return { channel: y, by: -0.1 * up };
    case "PageUp":
      return { channel: y, by: 0.1 * up };
    default:
      return undefined;
  }
}

/** Paints the area on `canvas` when a channel that it doesn't show changes. */
export function createAreaPaint(
  canvas: Accessor<HTMLCanvasElement | undefined>,
  color: Accessor<Color>,
  x: Accessor<ColorChannel>,
  y: Accessor<ColorChannel>,
  gamut: Accessor<ColorGamut>,
): void {
  const rest = createMemo(
    () => withChannel(withChannel(withChannel(color(), "alpha", 100), x(), 0), y(), 0),
    { equals: (a, b) => a.space === b.space && a.values.join() === b.values.join() },
  );
  createEffect(
    () => [canvas(), rest(), x(), y(), gamut()] as const,
    ([element, ...painted]) => {
      if (element) paintArea(element, ...painted);
    },
  );
}

type EyeDropperConstructor = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropper = () => (globalThis as { EyeDropper?: EyeDropperConstructor }).EyeDropper;

/** Whether the browser can pick a color from the screen: Chrome and Edge on a computer. */
export function canPickFromScreen(): boolean {
  return eyeDropper() !== undefined;
}

export function pickFromScreen(onPick: (color: string) => void): void {
  const EyeDropper = eyeDropper();
  if (!EyeDropper) return;
  // Escape cancels it, which rejects.
  void new EyeDropper().open().then(
    ({ sRGBHex }) => onPick(sRGBHex),
    () => undefined,
  );
}
