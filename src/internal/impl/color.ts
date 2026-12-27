// Colors for ColorPicker: the channels of a space, conversion between spaces, and how a color is written. Reading a
// color someone wrote is the browser's: CSS converts any color it knows to sRGB (`color(from … srgb r g b)`).

export type ColorSpace = "hsv" | "hsl" | "srgb" | "oklch";
export type ColorChannel =
  | "hue"
  | "saturation"
  | "brightness"
  | "lightness"
  | "chroma"
  | "red"
  | "green"
  | "blue"
  | "alpha";
export type ColorFormat = "hex" | "hsl" | "srgb" | "oklch";
export type ColorGamut = "srgb" | "p3" | false;

type Triple = [number, number, number];
/** A color as the picker's parts hold it: a value for each channel of its space, then alpha. */
export type Color = { space: ColorSpace; values: [...Triple, alpha: number] };

const CHANNELS: Record<ColorSpace, [ColorChannel, ColorChannel, ColorChannel]> = {
  hsv: ["hue", "saturation", "brightness"],
  hsl: ["hue", "saturation", "lightness"],
  srgb: ["red", "green", "blue"],
  oklch: ["lightness", "chroma", "hue"],
};

/** The channels an area and a slider edit when they aren't told: across, up, and the one left over. */
const DEFAULTS: Record<ColorSpace, [ColorChannel, ColorChannel, ColorChannel]> = {
  hsv: ["saturation", "brightness", "hue"],
  hsl: ["saturation", "lightness", "hue"],
  srgb: ["red", "green", "blue"],
  oklch: ["chroma", "lightness", "hue"],
};

export function defaultChannel(space: ColorSpace, part: "x" | "y" | "slider"): ColorChannel {
  return DEFAULTS[space][part === "x" ? 0 : part === "y" ? 1 : 2];
}

/** A channel's most, the step it is edited in, and what is written after it. Its least is 0. */
export function channelRange(channel: ColorChannel): { max: number; step: number; unit: string } {
  switch (channel) {
    case "hue":
      return { max: 360, step: 1, unit: "°" };
    case "chroma":
      return { max: 0.4, step: 0.004, unit: "" };
    case "red":
    case "green":
    case "blue":
      return { max: 255, step: 1, unit: "" };
    default:
      return { max: 100, step: 1, unit: "%" };
  }
}

const indexOf = (space: ColorSpace, channel: ColorChannel) =>
  channel === "alpha" ? 3 : (CHANNELS[space] as ColorChannel[]).indexOf(channel);

export function channelValue(color: Color, channel: ColorChannel): number {
  return color.values[indexOf(color.space, channel)] ?? 0;
}

/** The color with one channel changed. A channel that its space doesn't have changes nothing. */
export function withChannel(color: Color, channel: ColorChannel, value: number): Color {
  const index = indexOf(color.space, channel);
  if (index < 0 || Number.isNaN(value)) return color;
  const values: Color["values"] = [...color.values];
  values[index] = Math.min(channelRange(channel).max, Math.max(0, value));
  return { space: color.space, values };
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

export function channelText(color: Color, channel: ColorChannel): string {
  return `${round(channelValue(color, channel), channel === "chroma" ? 3 : 0)}`;
}

export function channelName(channel: ColorChannel): string {
  return channel[0].toUpperCase() + channel.slice(1);
}

// sRGB's curve, both ways. Continued below 0 and above 1, for colors outside of it.
const toLinear = (v: number) => {
  const a = Math.abs(v);
  return Math.sign(v) * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4);
};
const fromLinear = (v: number) => {
  const a = Math.abs(v);
  return Math.sign(v) * (a <= 0.0031308 ? a * 12.92 : 1.055 * a ** (1 / 2.4) - 0.055);
};

// OKLab, from https://bottosson.github.io/posts/oklab: `lightness` from 0 to 100.
function oklchToLinear([lightness, chroma, hue]: Triple): Triple {
  const L = lightness / 100;
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function linearToOklch([r, g, b]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  return [lightness * 100, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

// Display P3's own red, green and blue, which have sRGB's curve.
const linearToP3 = ([r, g, b]: Triple): Triple => [
  0.8224619688 * r + 0.1775380312 * g,
  0.0331941989 * r + 0.9668058011 * g,
  0.0170826307 * r + 0.0723974407 * g + 0.9105199286 * b,
];

/** The color in sRGB, from 0 to 1. Outside of that range when sRGB can't show it. */
export function toRgb({ space, values: [a, b, c] }: Color): Triple {
  if (space === "srgb") return [a / 255, b / 255, c / 255];
  if (space === "oklch") return oklchToLinear([a, b, c]).map(fromLinear) as Triple;
  // Both have a lightest and a darkest channel, and the hue says where the third is between them.
  const [s, v] = [b / 100, c / 100];
  const spread = space === "hsv" ? v * s : (1 - Math.abs(2 * v - 1)) * s;
  const most = space === "hsv" ? v : v + spread / 2;
  const at = (n: number) => {
    const k = (n + a / 60) % 6;
    return most - spread * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [at(5), at(3), at(1)];
}

function fromRgb(space: ColorSpace, rgb: Triple): Triple {
  const [r, g, b] = rgb;
  if (space === "srgb") return [r * 255, g * 255, b * 255];
  if (space === "oklch") return linearToOklch(rgb.map(toLinear) as Triple);
  const most = Math.max(r, g, b);
  const spread = most - Math.min(r, g, b);
  const sector =
    spread === 0
      ? 0
      : most === r
        ? ((g - b) / spread + 6) % 6
        : most === g
          ? (b - r) / spread + 2
          : (r - g) / spread + 4;
  const lightness = most - spread / 2;
  const full = space === "hsv" ? most : 1 - Math.abs(2 * lightness - 1);
  const saturation = full <= 0 ? 0 : spread / full;
  return [sector * 60, saturation * 100, (space === "hsv" ? most : lightness) * 100];
}

// With the room that rounding needs. Less of it at 0: there it is a third of the way to the edge for a dark color.
const isShown = ([r, g, b]: Triple) => Math.min(r, g, b) >= -1e-7 && Math.max(r, g, b) <= 1 + 3e-5;

/** Whether a screen with that gamut can show the color. Every color of the other spaces is inside both. */
export function isInGamut({ space, values: [a, b, c] }: Color, gamut: ColorGamut): boolean {
  if (!gamut || space !== "oklch") return true;
  const linear = oklchToLinear([a, b, c]);
  return isShown(gamut === "p3" ? linearToP3(linear) : linear);
}

/** The color with the same lightness and hue that is inside the gamut, as colorful as it can be there. */
export function intoGamut(color: Color, gamut: ColorGamut): Color {
  if (isInGamut(color, gamut)) return color;
  let low = 0;
  let high = channelValue(color, "chroma");
  for (let i = 0; i < 16; i++) {
    const middle = (low + high) / 2;
    if (isInGamut(withChannel(color, "chroma", middle), gamut)) low = middle;
    else high = middle;
  }
  return withChannel(color, "chroma", low);
}

/** `rgb` and its alpha, from 0 to 1, in `space`. A gray has no hue and black no saturation: they stay `previous`'s. */
export function colorFromRgb(
  [r, g, b, alpha]: [...Triple, number],
  space: ColorSpace,
  gamut: ColorGamut,
  previous?: Color,
): Color {
  let rgb: Triple = [r, g, b];
  // Outside of sRGB, the other spaces have no such color.
  if (space !== "oklch" && rgb.some((v) => v < 0 || v > 1)) {
    const vivid: Color = { space: "oklch", values: [...fromRgb("oklch", rgb), 100] };
    rgb = toRgb(intoGamut(vivid, "srgb")).map((v) => Math.min(1, Math.max(0, v))) as Triple;
  }
  const values = fromRgb(space, rgb);
  if (previous?.space === space && space !== "srgb") {
    const [hue, chroma] = space === "oklch" ? [2, 1] : [0, 1];
    if (values[chroma] < (space === "oklch" ? 1e-4 : 1e-2)) {
      values[hue] = previous.values[hue];
      if (space !== "oklch" && values[2] === 0) values[chroma] = previous.values[chroma];
    }
  }
  return intoGamut({ space, values: [...values, alpha * 100] }, gamut);
}

const byte = (v: number) =>
  Math.round(Math.min(1, Math.max(0, v)) * 255)
    .toString(16)
    .padStart(2, "0");

/** The color as CSS. */
export function writeColor(color: Color, format: ColorFormat): string {
  const alpha = color.values[3] / 100;
  const end = alpha < 1 ? ` / ${round(alpha, 3)})` : ")";
  const rgb = toRgb(color);
  if (format === "hex") return `#${rgb.map(byte).join("")}${alpha < 1 ? byte(alpha) : ""}`;
  if (format === "srgb") {
    return `rgb(${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(" ")}${end}`;
  }
  const [a, b, c] = color.space === format ? color.values : fromRgb(format, rgb);
  return format === "hsl"
    ? `hsl(${round(a, 2)} ${round(b, 2)}% ${round(c, 2)}%${end}`
    : `oklch(${round(a / 100, 4)} ${round(b, 4)} ${round(c, 2)}${end}`;
}

/** The value a picker writes for the color, in the space it edits unless told: hex for hsv, which CSS has not. */
export function valueOf(color: Color, format: ColorFormat | undefined, gamut: ColorGamut): string {
  return writeColor(intoGamut(color, gamut), format ?? (color.space === "hsv" ? "hex" : color.space));
}

/** Any CSS color in sRGB with its alpha, from 0 to 1, or undefined for text that isn't one. */
export function parseColor(text: string): [...Triple, number] | undefined {
  const inSrgb = `color(from ${text} srgb r g b / alpha)`;
  if (!CSS.supports("color", inSrgb)) return undefined;
  // Only an element in the document has computed styles.
  const probe = document.createElement("i");
  // Forced colors would answer with the page's text color.
  probe.style.forcedColorAdjust = "none";
  probe.style.color = inSrgb;
  document.documentElement.append(probe);
  const found = getComputedStyle(probe).color.match(/-?[\d.]+(e-?\d+)?/g);
  probe.remove();
  if (!found) return undefined;
  const [r, g, b, alpha = 1] = found.map(Number);
  return [r, g, b, alpha];
}

/** A CSS color in the picker's space, or undefined for text that isn't one. */
export function readColor(
  text: string,
  space: ColorSpace,
  gamut: ColorGamut,
  previous?: Color,
): Color | undefined {
  const rgb = parseColor(text);
  return rgb && colorFromRgb(rgb, space, gamut, previous);
}

/** Black, for a value that isn't a color. */
export function readColorOrBlack(
  text: string,
  space: ColorSpace,
  gamut: ColorGamut,
  previous?: Color,
): Color {
  return readColor(text, space, gamut, previous) ?? colorFromRgb([0, 0, 0, 1], space, gamut, previous);
}

/** Whether both look the same, however they are written. */
export function sameColor(a: Color, b: Color): boolean {
  const [x, y] = [toRgb(a), toRgb(b)];
  return x.every((v, i) => Math.abs(v - y[i]) < 1 / 500) && Math.abs(a.values[3] - b.values[3]) < 0.5;
}

/** A gradient through a channel, with the color's other channels as they are, for a slider's track. */
export function channelGradient(
  color: Color,
  channel: ColorChannel,
  gamut: ColorGamut,
  direction: string,
): string {
  const { max } = channelRange(channel);
  const opaque = channel === "alpha" ? color : withChannel(color, "alpha", 100);
  const stops = Array.from({ length: 13 }, (_, i) =>
    writeColor(
      intoGamut(withChannel(opaque, channel, (max * i) / 12), gamut),
      color.space === "oklch" ? "oklch" : "hsl",
    ),
  );
  return `linear-gradient(${direction}, ${stops.join(", ")})`;
}

/**
 * Gradients that draw an area of saturation and brightness, or of saturation and lightness. No gradients draw the
 * others: they need a canvas.
 */
export function areaGradient(color: Color, x: ColorChannel, y: ColorChannel): string | undefined {
  if (x !== "saturation" || (y !== "brightness" && y !== "lightness") || color.space === "oklch") {
    return undefined;
  }
  const hue = `hsl(${round(channelValue(color, "hue"), 2)} 100% 50%)`;
  return color.space === "hsv"
    ? `linear-gradient(to top, #000, #0000), linear-gradient(to right, #fff, ${hue})`
    : `linear-gradient(to top, #000, #0000 50%, #fff0 50%, #fff), linear-gradient(to right, #808080, ${hue})`;
}

/** Paints an area on its canvas, a point for each pixel. Those outside the gamut stay clear. */
export function paintArea(
  canvas: HTMLCanvasElement,
  color: Color,
  x: ColorChannel,
  y: ColorChannel,
  gamut: ColorGamut,
): void {
  const { width, height } = canvas;
  // The canvas keeps the color space it is first used with.
  const context = canvas.getContext("2d", {
    colorSpace: gamut === "p3" && color.space === "oklch" ? "display-p3" : "srgb",
  });
  if (!context) return;
  const image = context.createImageData(width, height);
  const across = channelRange(x).max / (width - 1);
  const up = channelRange(y).max / (height - 1);
  // One color for every pixel: a drag along the hue paints this for each frame.
  const [column, row] = [indexOf(color.space, x), indexOf(color.space, y)];
  const values: Color["values"] = [...color.values];
  const point: Color = { space: color.space, values };
  for (let pixel = 0; pixel < width * height; pixel++) {
    values[column] = (pixel % width) * across;
    values[row] = (height - 1 - Math.floor(pixel / width)) * up;
    let rgb: Triple;
    if (color.space === "oklch") {
      const linear = oklchToLinear(values as unknown as Triple);
      const shown = gamut === "p3" ? linearToP3(linear) : linear;
      if (gamut && !isShown(shown)) continue;
      rgb = [fromLinear(shown[0]), fromLinear(shown[1]), fromLinear(shown[2])];
    } else {
      rgb = toRgb(point);
    }
    image.data[pixel * 4] = rgb[0] * 255;
    image.data[pixel * 4 + 1] = rgb[1] * 255;
    image.data[pixel * 4 + 2] = rgb[2] * 255;
    image.data[pixel * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}
