// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type Color, type ColorChannel, type ColorGamut } from "./color.ts";
export { areaGradient, channelGradient, channelName, channelRange, channelText, channelValue, defaultChannel, intoGamut, isInGamut, readColor, readColorOrBlack, sameColor, valueOf, withChannel, } from "./color.ts";
/** Follows the pointer from a press on `area`, unless the picker is disabled (a `<fieldset>` does that too). */
export declare function startDrag(event: PointerEvent, area: HTMLElement): boolean;
/** Calls `onRelease` once a press on `input` has ended, after the `change` it may have fired. */
export declare function createRelease(input: Accessor<HTMLInputElement | undefined>, onRelease: () => void): void;
/** Where a dragging pointer is in `area`, from 0 to 1 across and up. Undefined when it isn't dragging. */
export declare function dragPoint(event: PointerEvent, area: HTMLElement): {
    x: number;
    y: number;
} | undefined;
/** Which channel a key moves on the area, and by how much. */
export declare function areaKey(event: KeyboardEvent, x: ColorChannel, y: ColorChannel): {
    channel: ColorChannel;
    by: number;
} | undefined;
/** Paints the area on `canvas` when a channel that it doesn't show changes. */
export declare function createAreaPaint(canvas: Accessor<HTMLCanvasElement | undefined>, color: Accessor<Color>, x: Accessor<ColorChannel>, y: Accessor<ColorChannel>, gamut: Accessor<ColorGamut>): void;
/** Whether the browser can pick a color from the screen: Chrome and Edge on a computer. */
export declare function canPickFromScreen(): boolean;
export declare function pickFromScreen(onPick: (color: string) => void): void;
