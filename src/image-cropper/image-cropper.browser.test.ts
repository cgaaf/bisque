import { expect, test } from "vitest";
import { cropImage } from "../internal/impl/image-cropper.ts";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const press = (app: App, name: string) => app.user.click(app.getByRole("button", { name }));
const crop = (app: App) => app.getByTestId("crop").textContent;
/** What was reported since the last time. */
const log = async (app: App) => {
  const text = app.getByTestId("log").textContent;
  await press(app, "Clear");
  return text;
};
/** Where a part shows in the viewport: left, top, width and height. */
const place = (app: App, id: string) => {
  const viewport = app.getByTestId("viewport").getBoundingClientRect();
  const { left, top, width, height } = app.getByTestId(id).getBoundingClientRect();
  return [left - viewport.left, top - viewport.top, width, height].map(Math.round);
};
/** Synthetic pointers can't be captured: the element says it has them, and is told when they go. */
const pointer = (target: HTMLElement, type: string, x: number, y: number, init: PointerEventInit = {}) => {
  target.setPointerCapture = () => undefined;
  target.releasePointerCapture = () => undefined;
  const { left, top } = document.querySelector("[data-testid=viewport]")!.getBoundingClientRect();
  const shared = { button: 0, isPrimary: true, pointerId: 1, bubbles: true, cancelable: true, ...init };
  target.dispatchEvent(new PointerEvent(type, { ...shared, clientX: left + x, clientY: top + y }));
  return frame();
};
/** The size of an image, and its corners' colors from the top left clockwise: red, green, blue and alpha, each 0 or 1. */
const cornersOf = async (blob: Blob) => {
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  context.drawImage(bitmap, 0, 0);
  const corners = [
    [0, 0],
    [width - 1, 0],
    [width - 1, height - 1],
    [0, height - 1],
  ].map(([x, y]) => [...context.getImageData(x, y, 1, 1).data].map((v) => Math.round(v / 255)).join(""));
  return [width, height, ...corners];
};
const open = async () => {
  const app = mount(basic);
  await expect.poll(() => crop(app)).not.toBe("");
  return app;
};

test("the crop starts in the middle once the image loads, and CSS puts the parts there", async () => {
  const app = mount(basic);
  expect(app.getByTestId("root").hasAttribute("data-loading")).toBe(true);
  expect(app.getByTestId("selection").hidden).toBe(true);
  await expect.poll(() => crop(app)).toBe("40 20 320 160");
  expect(app.getByTestId("root").hasAttribute("data-loading")).toBe(false);
  expect(await log(app)).toBe("change 40 20 320 160");
  // 400 by 200 in 200 by 200: half as large, in the middle.
  expect(place(app, "image")).toEqual([0, 50, 200, 100]);
  expect(place(app, "selection")).toEqual([20, 60, 160, 80]);
  expect(place(app, "se").slice(0, 2)).toEqual([180, 140]);
  expect(place(app, "w").slice(0, 2)).toEqual([20, 100]);
  expect(app.getByRole("slider", { name: "Crop" }).getAttribute("aria-valuetext")).toBe(
    "320 by 160 pixels, at 40, 20",
  );
  expect(app.getByRole("slider", { name: "Bottom right corner" })).toBe(app.getByTestId("se"));
});

test("a drag moves the selection within the image, and commits once", async () => {
  const app = await open();
  await log(app);
  const selection = app.getByTestId("selection");
  await pointer(selection, "pointerdown", 100, 100);
  expect(document.activeElement).toBe(selection);
  expect(app.getByTestId("root").hasAttribute("data-dragging")).toBe(true);
  await pointer(selection, "pointermove", 105, 100);
  await pointer(selection, "pointermove", 190, 95);
  await pointer(selection, "lostpointercapture", 190, 95);
  expect(app.getByTestId("root").hasAttribute("data-dragging")).toBe(false);
  expect(await log(app)).toBe("change 50 20 320 160, change 80 10 320 160, commit 80 10 320 160");
  // A press alone changes nothing.
  await pointer(selection, "pointerdown", 100, 100);
  await pointer(selection, "lostpointercapture", 100, 100);
  expect(await log(app)).toBe("");
});

test("a handle resizes from its edge or corner, and Shift or a ratio keeps the shape", async () => {
  const app = await open();
  const corner = app.getByTestId("se");
  await pointer(corner, "pointerdown", 180, 140);
  await pointer(corner, "pointermove", 120, 130);
  expect(crop(app)).toBe("40 20 200 140");
  await pointer(corner, "pointermove", 120, 110, { shiftKey: true });
  expect(crop(app)).toBe("40 20 200 100");
  await pointer(corner, "pointermove", 0, 0);
  expect(crop(app)).toBe("40 20 10 10");
  await pointer(corner, "pointermove", 120, 130);
  await pointer(corner, "lostpointercapture", 120, 130);
  const edge = app.getByTestId("w");
  await pointer(edge, "pointerdown", 20, 100);
  await pointer(edge, "pointermove", -50, 0);
  expect(crop(app)).toBe("0 20 240 140");
  await pointer(edge, "lostpointercapture", -50, 0);
  await log(app);
  // As large as it was, about the same middle.
  await press(app, "Square");
  await frame();
  expect(await log(app)).toBe("change 28 0 183 183");
});

test("Escape puts back what a drag did", async () => {
  const app = await open();
  await log(app);
  const selection = app.getByTestId("selection");
  await pointer(selection, "pointerdown", 100, 100);
  await pointer(selection, "pointermove", 105, 100);
  await app.user.keyboard("{Escape}");
  await pointer(selection, "pointermove", 110, 100);
  await pointer(selection, "lostpointercapture", 110, 100);
  expect(await log(app)).toBe("change 50 20 320 160, change 40 20 320 160");
  expect(app.getByTestId("root").hasAttribute("data-dragging")).toBe(false);
});

test("keys move, resize, zoom and turn, and commit each time", async () => {
  const app = await open();
  await log(app);
  app.getByTestId("selection").focus();
  await app.user.keyboard("{ArrowLeft}");
  expect(await log(app)).toBe("change 38 20 320 160, commit 38 20 320 160");
  app.getByTestId("selection").focus();
  await app.user.keyboard("{Shift>}{ArrowDown}{/Shift}");
  expect(crop(app)).toBe("38 40 320 160");
  await app.user.keyboard("r");
  expect(crop(app)).toBe("0 38 160 320 r90");
  await app.user.keyboard("{Shift>}r{/Shift}");
  expect(crop(app)).toBe("38 40 320 160");
  await app.user.keyboard("+");
  expect(crop(app)).toBe("53 47 291 145");
  await app.user.keyboard("{Tab}");
  expect(document.activeElement).toBe(app.getByTestId("se"));
  await app.user.keyboard("{ArrowLeft}");
  expect(crop(app)).toBe("53 47 289 145");
});

test("the zoom, and the buttons that turn and mirror", async () => {
  const app = await open();
  await log(app);
  const zoom = app.getByRole<HTMLInputElement>("slider", { name: "Zoom" });
  expect([zoom.value, zoom.max, zoom.getAttribute("aria-valuetext")]).toEqual(["1.25", "10", "125%"]);
  zoom.value = "2";
  zoom.dispatchEvent(new Event("input", { bubbles: true }));
  await frame();
  zoom.dispatchEvent(new Event("change", { bubbles: true }));
  await frame();
  expect(await log(app)).toBe("change 100 50 200 100, commit 100 50 200 100");
  await press(app, "Rotate");
  expect(crop(app)).toBe("50 100 100 200 r90");
  // Turned, the image is 200 by 400.
  expect(place(app, "image")).toEqual([50, 0, 100, 200]);
  await press(app, "Flip");
  expect(crop(app)).toBe("50 100 100 200 r90 f");
  await press(app, "Rotate");
  expect(crop(app)).toBe("100 50 200 100 f");
});

test("a frame stays still while the image is panned, zoomed and pinched under it", async () => {
  const app = await open();
  await press(app, "Frame");
  await frame();
  await log(app);
  const viewport = app.getByTestId("viewport");
  const still = [0, 0, 200, 200];
  expect(place(app, "selection")).toEqual(still);
  expect(app.getByTestId("se").hidden).toBe(true);
  expect(crop(app)).toBe("100 0 200 200");
  await pointer(viewport, "pointerdown", 100, 100);
  expect(document.activeElement).toBe(app.getByTestId("selection"));
  await pointer(viewport, "pointermove", 130, 100);
  expect(crop(app)).toBe("70 0 200 200");
  // A second finger: twice as far apart is twice as large, around the point between them.
  await pointer(viewport, "pointerdown", 170, 100, { pointerId: 2, isPrimary: false });
  await pointer(viewport, "pointermove", 110, 100);
  await pointer(viewport, "pointermove", 190, 100, { pointerId: 2, isPrimary: false });
  expect(crop(app)).toBe("145 50 100 100");
  expect(place(app, "selection")).toEqual(still);
  await pointer(viewport, "lostpointercapture", 110, 100);
  await pointer(viewport, "pointermove", 180, 100, { pointerId: 2, isPrimary: false });
  expect(crop(app)).toBe("150 50 100 100");
  await log(app);
  await pointer(viewport, "lostpointercapture", 180, 100, { pointerId: 2 });
  expect(await log(app)).toBe("commit 150 50 100 100");
  const { left, top } = viewport.getBoundingClientRect();
  const wheel = (deltaY: number) => {
    const event = new WheelEvent("wheel", {
      deltaY,
      bubbles: true,
      cancelable: true,
      clientX: left,
      clientY: top,
    });
    viewport.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    return frame();
  };
  await wheel(100);
  await wheel(246.574);
  // Half the zoom, about the top left corner.
  expect(crop(app)).toBe("150 0 200 200");
  expect(app.getByTestId("log").textContent).not.toContain("commit");
  await expect.poll(() => app.getByTestId("log").textContent).toContain("commit 150 0 200 200");
});

test("the owner's crop is what shows", async () => {
  const app = await open();
  await press(app, "Refuse");
  await log(app);
  const zoom = app.getByRole<HTMLInputElement>("slider", { name: "Zoom" });
  zoom.value = "2";
  zoom.dispatchEvent(new Event("input", { bubbles: true }));
  await frame();
  expect(place(app, "selection")).toEqual([20, 60, 160, 80]);
  expect(zoom.value).toBe("1.25");
});

test("another image starts another crop, and a broken one has none", async () => {
  const app = await open();
  await press(app, "Control");
  await log(app);
  await press(app, "Other image");
  await expect.poll(() => crop(app)).toBe("10 10 80 80");
  expect(await log(app)).toBe("change 10 10 80 80");
  await press(app, "Broken image");
  await expect.poll(() => app.getByTestId("root").hasAttribute("data-error")).toBe(true);
  expect(app.getByTestId("selection").hidden).toBe(true);
  expect(app.getByRole<HTMLButtonElement>("button", { name: "Rotate" }).disabled).toBe(true);
  await press(app, "Other image");
  await expect.poll(() => app.getByTestId("root").hasAttribute("data-error")).toBe(false);
  expect(place(app, "selection")).toEqual([20, 20, 160, 160]);
});

test("disabled, nothing takes focus or changes", async () => {
  const app = await open();
  await press(app, "Disable");
  await log(app);
  const selection = app.getByTestId("selection");
  selection.focus();
  expect(document.activeElement).not.toBe(selection);
  await pointer(selection, "pointerdown", 100, 100);
  await pointer(selection, "pointermove", 150, 100);
  expect(crop(app)).toBe("40 20 320 160");
  expect(app.getByRole<HTMLInputElement>("slider", { name: "Zoom" }).disabled).toBe(true);
});

test("cropImage makes an image of the crop", async () => {
  const app = await open();
  const image = app.getByTestId<HTMLImageElement>("image");
  const [red, green, blue, clear] = ["1001", "0101", "0011", "0000"];
  const middle = { x: 100, y: 50, width: 200, height: 100 };
  expect(await cornersOf(await cropImage(image, middle))).toEqual([200, 100, red, green, blue, clear]);
  const turned = { x: 50, y: 100, width: 100, height: 200, rotation: 90 as const };
  expect(await cornersOf(await cropImage(image.src, turned))).toEqual([100, 200, clear, red, green, blue]);
  const mirrored = { ...turned, flipped: true };
  expect(await cornersOf(await cropImage(image, mirrored, { width: 50 }))).toEqual([
    50,
    100,
    red,
    clear,
    blue,
    green,
  ]);
  const left = { x: 0, y: 0, width: 200, height: 100 };
  expect(await cornersOf(await cropImage(image, left, { round: true }))).toEqual([
    200,
    100,
    clear,
    clear,
    clear,
    clear,
  ]);
});

test("an owner may round the crop to whole pixels, whatever the ratio", async () => {
  const app = await open();
  await log(app);
  await press(app, "Round");
  await frame();
  expect(await log(app)).toBe("change 52 13 295 174");
  await frame();
  app.getByTestId("selection").focus();
  await app.user.keyboard("{ArrowRight}");
  expect((await log(app))!.split(", ")).toHaveLength(2);
});

test("disabled during a drag, the crop stays as it was then", async () => {
  const app = await open();
  await log(app);
  const selection = app.getByTestId("selection");
  await pointer(selection, "pointerdown", 100, 100);
  await pointer(selection, "pointermove", 105, 100);
  await press(app, "Disable");
  await pointer(selection, "pointermove", 110, 100);
  await pointer(selection, "lostpointercapture", 110, 100);
  expect(await log(app)).toBe("change 50 20 320 160, commit 50 20 320 160");
});
