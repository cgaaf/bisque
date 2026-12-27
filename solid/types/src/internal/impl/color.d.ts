// Generated from src: change that.

export type ColorSpace = "hsv" | "hsl" | "srgb" | "oklch";
export type ColorChannel = "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue" | "alpha";
export type ColorFormat = "hex" | "hsl" | "srgb" | "oklch";
export type ColorGamut = "srgb" | "p3" | false;
type Triple = [number, number, number];
/** A color as the picker's parts hold it: a value for each channel of its space, then alpha. */
export type Color = {
    space: ColorSpace;
    values: [...Triple, alpha: number];
};
export declare function defaultChannel(space: ColorSpace, part: "x" | "y" | "slider"): ColorChannel;
/** A channel's most, the step it is edited in, and what is written after it. Its least is 0. */
export declare function channelRange(channel: ColorChannel): {
    max: number;
    step: number;
    unit: string;
};
export declare function channelValue(color: Color, channel: ColorChannel): number;
/** The color with one channel changed. A channel that its space doesn't have changes nothing. */
export declare function withChannel(color: Color, channel: ColorChannel, value: number): Color;
export declare function channelText(color: Color, channel: ColorChannel): string;
export declare function channelName(channel: ColorChannel): string;
/** The color in sRGB, from 0 to 1. Outside of that range when sRGB can't show it. */
export declare function toRgb({ space, values: [a, b, c] }: Color): Triple;
/** Whether a screen with that gamut can show the color. Every color of the other spaces is inside both. */
export declare function isInGamut({ space, values: [a, b, c] }: Color, gamut: ColorGamut): boolean;
/** The color with the same lightness and hue that is inside the gamut, as colorful as it can be there. */
export declare function intoGamut(color: Color, gamut: ColorGamut): Color;
/** `rgb` and its alpha, from 0 to 1, in `space`. A gray has no hue and black no saturation: they stay `previous`'s. */
export declare function colorFromRgb([r, g, b, alpha]: [...Triple, number], space: ColorSpace, gamut: ColorGamut, previous?: Color): Color;
/** The color as CSS. */
export declare function writeColor(color: Color, format: ColorFormat): string;
/** The value a picker writes for the color, in the space it edits unless told: hex for hsv, which CSS has not. */
export declare function valueOf(color: Color, format: ColorFormat | undefined, gamut: ColorGamut): string;
/** Any CSS color in sRGB with its alpha, from 0 to 1, or undefined for text that isn't one. */
export declare function parseColor(text: string): [...Triple, number] | undefined;
/** A CSS color in the picker's space, or undefined for text that isn't one. */
export declare function readColor(text: string, space: ColorSpace, gamut: ColorGamut, previous?: Color): Color | undefined;
/** Black, for a value that isn't a color. */
export declare function readColorOrBlack(text: string, space: ColorSpace, gamut: ColorGamut, previous?: Color): Color;
/** Whether both look the same, however they are written. */
export declare function sameColor(a: Color, b: Color): boolean;
/** A gradient through a channel, with the color's other channels as they are, for a slider's track. */
export declare function channelGradient(color: Color, channel: ColorChannel, gamut: ColorGamut, direction: string): string;
/**
 * Gradients that draw an area of saturation and brightness, or of saturation and lightness. No gradients draw the
 * others: they need a canvas.
 */
export declare function areaGradient(color: Color, x: ColorChannel, y: ColorChannel): string | undefined;
/** Paints an area on its canvas, a point for each pixel. Those outside the gamut stay clear. */
export declare function paintArea(canvas: HTMLCanvasElement, color: Color, x: ColorChannel, y: ColorChannel, gamut: ColorGamut): void;
export {};
