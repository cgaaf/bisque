import { describe, expect, test } from "vitest";
import {
  firstCrop,
  fitCrop,
  flipCrop,
  furthestZoom,
  isRounding,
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

// The same numbers in every run.
let seed = 11;
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};
const between = (low: number, high: number) => low + random() * (high - low);
const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)];

const EDGES: CropEdges[] = ([-1, 0, 1] as const)
  .flatMap((x) => ([-1, 0, 1] as const).map((y) => ({ x, y })))
  .filter(({ x, y }) => x !== 0 || y !== 0);

function anyLimits(free = random() < 0.5): CropLimits {
  return {
    width: Math.ceil(between(1, 5000)),
    height: Math.ceil(between(1, 5000)),
    aspectRatio: free ? undefined : between(0.2, 5),
    // Some are larger than the image.
    minWidth: pick([1, 1, 40, 900]),
    minHeight: pick([1, 1, 40, 900]),
    maxZoom: pick([1, 4, 10]),
  };
}
const anyCrop = (limits: CropLimits): ImageCrop =>
  fitCrop(
    {
      x: between(-0.2, 1) * limits.width,
      y: between(-0.2, 1) * limits.height,
      width: between(0.01, 1.2) * limits.width,
      height: between(0.01, 1.2) * limits.height,
      rotation: pick([0, 90, 180, 270] as const),
      flipped: random() < 0.5,
    },
    limits,
  );
const anyMove = (limits: CropLimits): CropPoint => ({
  x: between(-1, 1) * limits.width,
  y: between(-1, 1) * limits.height,
});

/** Where a point of the crop, from 0 to 1 across and down it, is on the image before it is turned and mirrored. */
function onImage(crop: ImageCrop, limits: CropLimits, across: number, down: number): CropPoint {
  const shown = shownSize(crop, limits);
  const x = crop.x + across * crop.width;
  const y = crop.y + down * crop.height;
  const unflipped = crop.flipped === true ? shown.width - x : x;
  switch (crop.rotation ?? 0) {
    case 90:
      return { x: y, y: limits.height - unflipped };
    case 180:
      return { x: limits.width - unflipped, y: limits.height - y };
    case 270:
      return { x: limits.width - y, y: unflipped };
    default:
      return { x: unflipped, y };
  }
}
const near = (a: CropPoint, b: CropPoint) => Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3;

/** Whether a point is at the same part of a side from `b` as it was from `a`, or an edge of the image was in the way. */
const kept = (point: number, a: number, sizeA: number, b: number, sizeB: number, size: number) =>
  b < 1e-3 || b + sizeB > size - 1e-3 || Math.abs((point - a) / sizeA - (point - b) / sizeB) < 1e-3;

/** What the limits promise of every crop. */
function problems(crop: ImageCrop, limits: CropLimits): string[] {
  const image = shownSize(crop, limits);
  const { aspectRatio: ratio, minWidth, minHeight } = limits;
  const found: string[] = [];
  const slack = 1e-6 * Math.max(image.width, image.height);
  if (![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite)) found.push("not a number");
  if (crop.x < -slack || crop.x + crop.width > image.width + slack) found.push("outside across");
  if (crop.y < -slack || crop.y + crop.height > image.height + slack) found.push("outside down");
  if (!(crop.width > 0 && crop.height > 0)) found.push("empty");
  if (ratio !== undefined && Math.abs(crop.width - crop.height * ratio) > slack * 10) found.push("ratio");
  // As small as asked, or as large as it can be.
  const full = crop.width > image.width - slack || crop.height > image.height - slack;
  if (crop.width < minWidth - slack && !full) found.push("narrow");
  if (crop.height < minHeight - slack && !full) found.push("short");
  if (!sameCrop(fitCrop(crop, limits), crop) || fitCrop(crop, limits) !== crop)
    found.push("fits differently");
  return found;
}

describe("crops", () => {
  test("whatever is done to a crop, the limits allow it", () => {
    for (let i = 0; i < 4000; i++) {
      const limits = anyLimits();
      let crop = random() < 0.2 ? firstCrop(limits, pick([0.8, 1])) : anyCrop(limits);
      for (let step = 0; step < 6; step++) {
        const [name, act] = pick<[string, () => ImageCrop]>([
          ["move", () => moveCrop(crop, limits, anyMove(limits))],
          ["resize", () => resizeCrop(crop, limits, pick(EDGES), anyMove(limits))],
          ["zoom", () => zoomCrop(crop, limits, between(0, 12), anyMove(limits), anyMove(limits))],
          ["turn", () => turnCrop(crop, limits, pick([90, 180, -90] as const))],
          ["flip", () => flipCrop(crop, limits, pick(["horizontal", "vertical"] as const))],
        ]);
        const before = crop;
        crop = act();
        expect({ name, limits, before, crop, problems: problems(crop, limits) }).toMatchObject({
          problems: [],
        });
      }
    }
  });

  test("a crop rounded to whole pixels passes for the crop", () => {
    for (let i = 0; i < 4000; i++) {
      const limits = anyLimits();
      const crop = anyCrop(limits);
      const [x, y, width, height] = [crop.x, crop.y, crop.width, crop.height].map(Math.round);
      const rounded = { ...crop, x, y, width: Math.max(1, width), height: Math.max(1, height) };
      const fitted = fitCrop(rounded, limits);
      expect({ limits, crop, rounded, fitted, same: isRounding(rounded, fitted, limits) }).toMatchObject({
        same: true,
      });
    }
  });

  test("a resize leaves the opposite edges where they are", () => {
    for (let i = 0; i < 4000; i++) {
      const limits = anyLimits();
      const crop = anyCrop(limits);
      const edges = pick(EDGES);
      const next = resizeCrop(crop, limits, edges, anyMove(limits));
      const stays = (edge: -1 | 0 | 1, [a, sizeA]: number[], [b, sizeB]: number[]) => {
        if (edge === 0 && limits.aspectRatio === undefined) return Math.abs(a - b) + Math.abs(sizeA - sizeB);
        const part = edge === 0 ? 0.5 : edge > 0 ? 0 : 1;
        return Math.abs(a + sizeA * part - (b + sizeB * part));
      };
      const moved =
        stays(edges.x, [crop.x, crop.width], [next.x, next.width]) +
        stays(edges.y, [crop.y, crop.height], [next.y, next.height]);
      expect({ limits, crop, edges, next, still: moved < 1e-3 }).toMatchObject({ still: true });
    }
  });

  test("turning and mirroring keep the same part of the image, and come back", () => {
    for (let i = 0; i < 4000; i++) {
      // Nothing to refit: no ratio, and no smallest size that a turned crop could miss.
      const limits = { ...anyLimits(true), minWidth: 0.001, minHeight: 0.001 };
      const crop = anyCrop(limits);
      const [u, v] = [random(), random()];
      const from = onImage(crop, limits, u, v);
      const turned = turnCrop(crop, limits, 90);
      const across = flipCrop(crop, limits, "horizontal");
      const down = flipCrop(crop, limits, "vertical");
      expect({
        limits,
        crop,
        // A point goes clockwise with the image, and to the other side of a mirror.
        turned: near(onImage(turned, limits, 1 - v, u), from),
        across: near(onImage(across, limits, 1 - u, v), from),
        down: near(onImage(down, limits, u, 1 - v), from),
        back: sameCrop(turnCrop(turned, limits, -90), crop),
        half: sameCrop(turnCrop(turned, limits, 90), turnCrop(crop, limits, 180)),
        twice:
          sameCrop(flipCrop(across, limits, "horizontal"), crop) &&
          sameCrop(flipCrop(down, limits, "vertical"), crop),
      }).toMatchObject({ turned: true, across: true, down: true, back: true, half: true, twice: true });
    }
  });

  test("a zoom reaches its level, and keeps its point where it is unless an edge is in the way", () => {
    for (let i = 0; i < 4000; i++) {
      const limits = anyLimits();
      const crop = anyCrop(limits);
      const image = shownSize(crop, limits);
      const furthest = Math.max(zoomOf(crop, limits), furthestZoom(crop, limits));
      const zoom = between(1, furthest);
      const at = { x: crop.x + random() * crop.width, y: crop.y + random() * crop.height };
      const next = zoomCrop(crop, limits, zoom, at);
      expect({
        limits,
        crop,
        next,
        level: Math.abs(zoomOf(next, limits) - zoom) < 1e-3 * zoom,
        x: kept(at.x, crop.x, crop.width, next.x, next.width, image.width),
        y: kept(at.y, crop.y, crop.height, next.y, next.height, image.height),
      }).toMatchObject({ level: true, x: true, y: true });
    }
  });
});
