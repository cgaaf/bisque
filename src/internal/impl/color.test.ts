import { describe, expect, test } from "vitest";
import {
  channelRange,
  colorFromRgb,
  intoGamut,
  isInGamut,
  toRgb,
  writeColor,
  type Color,
  type ColorSpace,
} from "./color.ts";

const SPACES: ColorSpace[] = ["hsv", "hsl", "srgb", "oklch"];

// The same numbers in every run.
let seed = 7;
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};
const near = (a: number[], b: number[], by: number) => a.every((v, i) => Math.abs(v - b[i]) <= by);

describe("colors", () => {
  test("a color of a screen survives every space", () => {
    for (let i = 0; i < 5000; i++) {
      // Edges and grays too, where the hue has no value.
      const pick = () => (random() < 0.2 ? Math.round(random()) : Math.round(random() * 255) / 255);
      const gray = random() < 0.1 ? pick() : undefined;
      const rgb: [number, number, number, number] = [gray ?? pick(), gray ?? pick(), gray ?? pick(), 1];
      for (const space of SPACES) {
        const back = toRgb(colorFromRgb(rgb, space, "srgb"));
        expect({ rgb, space, back, same: near(back, rgb, 5e-4) }).toMatchObject({ same: true });
      }
    }
  });

  test("known colors", () => {
    const sky = [14 / 255, 165 / 255, 233 / 255, 1] as [number, number, number, number];
    const written = (space: ColorSpace, format: "hex" | "hsl" | "srgb" | "oklch") =>
      writeColor(colorFromRgb(sky, space, "srgb"), format);
    for (const space of SPACES) {
      expect([space, written(space, "hex")]).toEqual([space, "#0ea5e9"]);
      expect([space, written(space, "srgb")]).toEqual([space, "rgb(14 165 233)"]);
      expect([space, written(space, "hsl")]).toEqual([space, "hsl(198.63 88.66% 48.43%)"]);
      expect([space, written(space, "oklch")]).toEqual([space, "oklch(0.6847 0.1479 237.32)"]);
    }
  });

  test("a color outside the gamut moves to its edge, with its lightness and hue", () => {
    let moved = 0;
    for (let i = 0; i < 5000; i++) {
      const values: Color["values"] = [random() * 100, random() * 0.4, random() * 360, 100];
      const color: Color = { space: "oklch", values };
      for (const gamut of ["srgb", "p3"] as const) {
        const inside = intoGamut(color, gamut);
        const [lightness, chroma, hue] = inside.values;
        expect({
          values,
          gamut,
          inside: isInGamut(inside, gamut),
          kept: lightness === values[0] && hue === values[2] && chroma <= values[1],
          // A little more color would be outside again.
          edge:
            inside === color ||
            !isInGamut({ ...inside, values: [lightness, chroma + 1e-3, hue, 100] }, gamut) ||
            // Near black and white the edge isn't a single line.
            lightness < 2 ||
            lightness > 98,
        }).toMatchObject({ inside: true, kept: true, edge: true });
        if (inside !== color) moved++;
      }
    }
    expect(moved).toBeGreaterThan(1000);
  });

  test("a gray keeps the hue it had, and black its saturation", () => {
    const blue = colorFromRgb([0.1, 0.2, 0.9, 1], "hsv", "srgb");
    const [hue, saturation] = blue.values;
    expect(colorFromRgb([0.5, 0.5, 0.5, 1], "hsv", "srgb", blue).values).toEqual([hue, 0, 50, 100]);
    expect(colorFromRgb([0, 0, 0, 1], "hsv", "srgb", blue).values).toEqual([hue, saturation, 0, 100]);
  });

  test("a color that no other space has becomes the nearest that it has", () => {
    // Display P3's green.
    const green = colorFromRgb([-0.511, 1.018, -0.311, 1], "hsv", "srgb");
    for (const [i, channel] of (["hue", "saturation", "brightness"] as const).entries()) {
      expect(green.values[i]).toBeGreaterThanOrEqual(0);
      expect(green.values[i]).toBeLessThanOrEqual(channelRange(channel).max);
    }
  });
});
