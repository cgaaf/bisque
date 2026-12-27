// Generated from color-picker.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/color-picker.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type ColorSpace = import("./impl/color.ts").ColorSpace;
export type ColorChannel = import("./impl/color.ts").ColorChannel;
export type ColorFormat = import("./impl/color.ts").ColorFormat;
export type ColorGamut = import("./impl/color.ts").ColorGamut;
export type Color = import("./impl/color.ts").Color;
export type Checked = [
  Conforms<Implementation["defaultChannel"], (space: ColorSpace, part: "x" | "y" | "slider") => ColorChannel>,
  Conforms<Implementation["channelRange"], (channel: ColorChannel) => { max: number; step: number; unit: string }>,
  Conforms<Implementation["channelValue"], (color: Color, channel: ColorChannel) => number>,
  Conforms<Implementation["channelText"], (color: Color, channel: ColorChannel) => string>,
  Conforms<Implementation["channelName"], (channel: ColorChannel) => string>,
  Conforms<Implementation["withChannel"], (color: Color, channel: ColorChannel, value: number) => Color>,
  Conforms<Implementation["isInGamut"], (color: Color, gamut: ColorGamut) => boolean>,
  Conforms<Implementation["intoGamut"], (color: Color, gamut: ColorGamut) => Color>,
  Conforms<Implementation["sameColor"], (a: Color, b: Color) => boolean>,
  Conforms<Implementation["valueOf"], (color: Color, format: ColorFormat | undefined, gamut: ColorGamut) => string>,
  Conforms<Implementation["readColor"], (text: string, space: ColorSpace, gamut: ColorGamut, previous: Color | undefined) => Color | undefined>,
  Conforms<Implementation["readColorOrBlack"], (text: string, space: ColorSpace, gamut: ColorGamut, previous: Color | undefined) => Color>,
  Conforms<Implementation["channelGradient"], (color: Color, channel: ColorChannel, gamut: ColorGamut, direction: string) => string>,
  Conforms<Implementation["areaGradient"], (color: Color, x: ColorChannel, y: ColorChannel) => string | undefined>,
  Conforms<Implementation["createShownValue"], (input: Accessor<HTMLInputElement | undefined>, text: Accessor<string>, revision: Accessor<number>) => void>,
  Conforms<Implementation["showValue"], (input: HTMLInputElement | undefined, text: string) => void>,
  Conforms<Implementation["startDrag"], (event: PointerEvent, area: HTMLElement) => boolean>,
  Conforms<Implementation["dragPoint"], (event: PointerEvent, area: HTMLElement) => { x: number; y: number } | undefined>,
  Conforms<Implementation["areaKey"], (event: KeyboardEvent, x: ColorChannel, y: ColorChannel) => { channel: ColorChannel; by: number } | undefined>,
  Conforms<Implementation["createAreaPaint"], (canvas: Accessor<HTMLCanvasElement | undefined>, color: Accessor<Color>, x: Accessor<ColorChannel>, y: Accessor<ColorChannel>, gamut: Accessor<ColorGamut>) => void>,
  Conforms<Implementation["canPickFromScreen"], () => boolean>,
  Conforms<Implementation["pickFromScreen"], (onPick: (color: string) => void) => void>,
];
