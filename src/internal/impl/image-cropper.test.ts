import { createRoot } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { firstCrop, sameCrop, shownSize, type CropLimits, type ImageCrop } from "./crop.ts";
import { createCropChanges, type CropDrag, type CropStep } from "./image-cropper.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

// The same numbers in every run.
let seed = 5;
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};
const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)];

const limits: CropLimits = {
  width: 400,
  height: 200,
  aspectRatio: undefined,
  minWidth: 1,
  minHeight: 1,
  maxZoom: 10,
};

// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- it names which event this stands for
const event = <T extends Event>(init: object) =>
  ({ button: 0, preventDefault: () => undefined, ...init }) as unknown as T;
const at = () => ({ clientX: random() * 200, clientY: random() * 100 });

/** A cropper of a 400 by 200 image, as an owner sees it. */
function cropper() {
  const first = firstCrop(limits, 0.8);
  const seen = {
    crop: first,
    saved: first,
    dragging: undefined as CropDrag | undefined,
    commits: 0,
    extra: 0,
  };
  const onStep = (step: CropStep) => {
    if (step.isNew) seen.crop = step.crop;
    if (step.isDone) {
      seen.commits++;
      // A commit that says nothing new, or not what shows.
      if (sameCrop(step.crop, seen.saved) || !sameCrop(step.crop, seen.crop)) seen.extra++;
      seen.saved = step.crop;
    }
    seen.dragging = step.dragging;
  };
  // On the screen, half as large.
  const image = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: shownSize(seen.crop, limits).width / 2 }),
  } as HTMLElement;
  const changes = createRoot(() =>
    createCropChanges(
      () => seen.crop,
      () => limits,
      () => image,
      onStep,
    ),
  );
  const element = { setPointerCapture: () => undefined, releasePointerCapture: () => undefined };
  return {
    seen,
    changes,
    grab: (pointerId: number, drag: CropDrag) =>
      changes.grab(event<PointerEvent>({ pointerId, ...at() }), element as unknown as HTMLElement, drag),
    move: (pointerId: number) => changes.move(event<PointerEvent>({ pointerId, ...at() })),
    release: (pointerId: number) => changes.release(event<PointerEvent>({ pointerId })),
    wheel: () => changes.wheel(event<WheelEvent>({ deltaY: random() * 200 - 100, deltaMode: 0, ...at() })),
    key: (key: string) => changes.key(event<KeyboardEvent>({ key }), undefined),
  };
}

test("in any order of fingers, wheel and keys, what is saved last is what shows once all is still", () => {
  let commits = 0;
  for (let run = 0; run < 2000; run++) {
    const app = cropper();
    const done: string[] = [];
    for (let i = 0; i < 12; i++) {
      const finger = pick([1, 2]);
      const [name, act] = pick<[string, () => void]>([
        ["grab the selection", () => app.grab(finger, "selection")],
        ["grab a corner", () => app.grab(finger, "se")],
        ["grab the image", () => app.grab(finger, "image")],
        ["move", () => app.move(finger)],
        ["move", () => app.move(finger)],
        ["release", () => app.release(finger)],
        ["wheel", () => app.wheel()],
        ["rest", () => void vi.advanceTimersByTime(300)],
        ["key", () => app.key(pick(["ArrowLeft", "+", "-", "r"]))],
        ["Escape", () => app.key("Escape")],
      ]);
      const { dragging, commits: before } = app.seen;
      act();
      done.push(`${name} ${finger}`);
      // Only letting go ends a drag, or a key.
      const isCut =
        dragging !== undefined && app.seen.commits > before && name !== "release" && name !== "key";
      expect({ done, isCut, extra: app.seen.extra }).toMatchObject({ isCut: false, extra: 0 });
    }
    app.release(1);
    app.release(2);
    vi.advanceTimersByTime(300);
    expect({ done, still: sameCrop(app.seen.saved, app.seen.crop), dragging: app.seen.dragging }).toEqual({
      done,
      still: true,
      dragging: undefined,
    });
    commits += app.seen.commits;
  }
  // The runs did something.
  expect(commits).toBeGreaterThan(2000);
});

test("Escape puts back what was there before the drag, not before the wheel that it interrupted", () => {
  const app = cropper();
  app.wheel();
  const zoomed: ImageCrop = app.seen.crop;
  app.grab(1, "image");
  expect(app.seen.commits).toBe(1);
  app.move(1);
  app.key("Escape");
  app.release(1);
  expect(app.seen).toMatchObject({ crop: zoomed, saved: zoomed, commits: 1, dragging: undefined });
});
