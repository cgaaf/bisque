// Generated from src: change that.

// Generated from color-picker.d.rx by scripts/gen-dts.mjs. Do not edit.
export type ColorSpace = import("./impl/color.ts").ColorSpace;
export type ColorChannel = import("./impl/color.ts").ColorChannel;
export type ColorFormat = import("./impl/color.ts").ColorFormat;
export type ColorGamut = import("./impl/color.ts").ColorGamut;
export type Color = import("./impl/color.ts").Color;
export declare function defaultChannel(space: ColorSpace, part: "x" | "y" | "slider"): ColorChannel;
export declare function channelRange(channel: ColorChannel): { max: number; step: number; unit: string };
export declare function channelValue(color: Color, channel: ColorChannel): number;
export declare function channelText(color: Color, channel: ColorChannel): string;
export declare function channelName(channel: ColorChannel): string;
export declare function withChannel(color: Color, channel: ColorChannel, value: number): Color;
export declare function isInGamut(color: Color, gamut: ColorGamut): boolean;
export declare function intoGamut(color: Color, gamut: ColorGamut): Color;
export declare function sameColor(a: Color, b: Color): boolean;
export declare function valueOf(color: Color, format: ColorFormat | undefined, gamut: ColorGamut): string;
export declare function readColor(text: string, space: ColorSpace, gamut: ColorGamut, previous: Color | undefined): Color | undefined;
export declare function readColorOrBlack(text: string, space: ColorSpace, gamut: ColorGamut, previous: Color | undefined): Color;
export declare function channelGradient(color: Color, channel: ColorChannel, gamut: ColorGamut, direction: string): string;
export declare function areaGradient(color: Color, x: ColorChannel, y: ColorChannel): string | undefined;
export declare function startDrag(event: PointerEvent, area: HTMLElement): boolean;
export declare function createRelease(input: HTMLInputElement | undefined, onRelease: () => void): void;
export declare function dragPoint(event: PointerEvent, area: HTMLElement): { x: number; y: number } | undefined;
export declare function areaKey(event: KeyboardEvent, x: ColorChannel, y: ColorChannel): { channel: ColorChannel; by: number } | undefined;
export declare function createAreaPaint(canvas: HTMLCanvasElement | undefined, color: Color, x: ColorChannel, y: ColorChannel, gamut: ColorGamut): void;
export declare function canPickFromScreen(): boolean;
export declare function pickFromScreen(onPick: (color: string) => void): void;
