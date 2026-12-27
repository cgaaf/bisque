import { expect, test } from "vitest";
import { cdp, server } from "vitest/browser";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const input = (app: App, id: string) => app.getByTestId<HTMLInputElement>(id);
const log = (app: App) => app.getByTestId("log").textContent;
const sent = (app: App) => new FormData(app.getByTestId<HTMLFormElement>("form")).get("color");
const press = (app: App, name: string) => app.user.click(app.getByRole("button", { name }));
const thumb = (app: App) => {
  const { left, bottom } = app.getByTestId("thumb").style;
  return [left, bottom].map((v) => Math.round(Number.parseFloat(v)));
};
/** A pointer on `target`, at a part of its size from its left and top. */
const pointer = (target: HTMLElement, type: string, x: number, y: number) => {
  const { left, top, width, height } = target.getBoundingClientRect();
  const init = { button: 0, isPrimary: true, pointerId: 1, bubbles: true, cancelable: true };
  return target.dispatchEvent(
    new PointerEvent(type, { ...init, clientX: left + width * x, clientY: top + height * y }),
  );
};
const forced = (value: string) =>
  cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });
/** Synthetic pointers can't be captured: the area gets a capture of its own. */
const capturable = (target: HTMLElement) => {
  let captured = false;
  target.setPointerCapture = () => void (captured = true);
  target.hasPointerCapture = () => captured;
  return () => {
    captured = false;
    target.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 }));
  };
};

test("the parts show the value, in the channels of the space", async () => {
  const app = mount(basic);
  await frame();
  expect(input(app, "text").value).toBe("#336699");
  expect(thumb(app)).toEqual([67, 60]);
  expect(input(app, "slider").value).toBe("210");
  expect(input(app, "slider").getAttribute("aria-valuetext")).toBe("210°");
  expect(input(app, "alpha").value).toBe("100");
  expect(app.getByTestId("swatch").getAttribute("aria-label")).toBe("#336699");
  expect(app.getByRole("group", { name: "Accent" }).style.getPropertyValue("--color-picker-color")).toBe(
    "#336699",
  );
  expect(app.getByRole("slider", { name: "Saturation" }).getAttribute("aria-valuetext")).toBe("67%");
  await press(app, "srgb");
  await frame();
  expect(input(app, "text").value).toBe("rgb(51 102 153)");
  expect(input(app, "red").value).toBe("51");
  expect(app.getByRole("slider", { name: "Blue" })).toBe(input(app, "slider"));
});

test("a drag on the area reports each step, and commits once", async () => {
  const app = mount(basic);
  const area = app.getByTestId("area");
  const release = capturable(area);
  pointer(area, "pointerdown", 0, 0);
  await frame();
  expect(thumb(app)).toEqual([0, 100]);
  expect(area.contains(document.activeElement)).toBe(true);
  pointer(area, "pointermove", 1, 0);
  await frame();
  expect(thumb(app)).toEqual([100, 100]);
  release();
  await frame();
  // After the drag the pointer moves nothing.
  pointer(area, "pointermove", 0.5, 0.5);
  await frame();
  expect(log(app)).toBe("change #ffffff, change #0080ff, commit #0080ff");
  expect(sent(app)).toBe("#0080ff");
});

test("gray and black keep the hue, so a drag back out of the corner returns to it", async () => {
  const app = mount(basic);
  const area = app.getByTestId("area");
  const release = capturable(area);
  pointer(area, "pointerdown", 0, 1);
  release();
  await frame();
  expect(input(app, "text").value).toBe("#000000");
  expect(input(app, "slider").value).toBe("210");
  capturable(area);
  pointer(area, "pointerdown", 1, 0);
  await frame();
  expect(input(app, "text").value).toBe("#0080ff");
});

test("the arrow keys move both channels, from one Tab stop", async () => {
  const app = mount(basic);
  const inputs = [...app.getByTestId("thumb").querySelectorAll("input")];
  inputs[0].focus();
  await app.user.keyboard("{ArrowRight}");
  await frame();
  expect(thumb(app)).toEqual([68, 60]);
  await app.user.keyboard("{Shift>}{ArrowUp}{/Shift}");
  await frame();
  expect(thumb(app)).toEqual([68, 70]);
  // Screen readers read the channel that moved.
  expect(document.activeElement).toBe(inputs[1]);
  expect(inputs.map((el) => el.tabIndex)).toEqual([-1, 0]);
  await app.user.keyboard("{Home}");
  await frame();
  expect(thumb(app)).toEqual([0, 70]);
  expect(log(app).match(/commit/g)).toHaveLength(3);
});

test("a slider is a native range: a drag reports each step, and its end commits", async () => {
  const app = mount(basic);
  const slider = input(app, "slider");
  slider.value = "0";
  slider.dispatchEvent(new Event("input", { bubbles: true }));
  await frame();
  slider.value = "120";
  slider.dispatchEvent(new Event("input", { bubbles: true }));
  await frame();
  slider.dispatchEvent(new Event("change", { bubbles: true }));
  await frame();
  expect(log(app)).toBe("change #993333, change #339933, commit #339933");
  input(app, "alpha").focus();
  await app.user.keyboard("{ArrowDown}");
  await frame();
  expect(input(app, "alpha").value).toBe("99");
  expect(sent(app)).toBe("#339933fc");
});

test("the text reads any CSS color on Enter, and returns to the value for others and on Escape", async () => {
  const app = mount(basic);
  const text = input(app, "text");
  const type = async (typed: string) => {
    await app.user.clear(text);
    await app.user.type(text, typed);
    await frame();
    return text.value;
  };
  expect(await type("rebeccapurple{Enter}")).toBe("#663399");
  expect(log(app)).toBe("change #663399, commit #663399");
  expect(await type("not a color{Enter}")).toBe("#663399");
  expect(await type("inherit{Enter}")).toBe("#663399");
  expect(await type("red{Escape}")).toBe("#663399");
  expect(log(app)).toBe("change #663399, commit #663399");
  expect(await type("oklch(0.6847 0.1479 237.32 / 50%){Enter}")).toBe("#0ea5e980");
});

test("a number sets its channel when it is done, not while it is typed", async () => {
  const app = mount(basic);
  await press(app, "srgb");
  const red = input(app, "red");
  await app.user.clear(red);
  await app.user.type(red, "255");
  expect(log(app)).toBe("");
  await app.user.keyboard("{Enter}");
  await frame();
  expect(log(app)).toBe("change rgb(255 102 153), commit rgb(255 102 153)");
  await app.user.clear(red);
  await app.user.keyboard("{Enter}");
  await frame();
  expect(red.value).toBe("255");
});

test("a preset is checked while the picker has its color, however it is written", async () => {
  const app = mount(basic);
  await app.user.click(app.getByRole("radio", { name: "Sky" }));
  await frame();
  expect(log(app)).toBe("change #0ea5e9, commit #0ea5e9");
  await app.user.clear(input(app, "text"));
  await app.user.type(input(app, "text"), "white{Enter}");
  await frame();
  expect([input(app, "sky").checked, input(app, "white").checked]).toEqual([false, true]);
  input(app, "white").focus();
  await app.user.keyboard("{ArrowLeft}");
  await frame();
  expect(input(app, "text").value).toBe("#0000ff");
});

test("in oklch, a color past the edge is the closest inside, where the thumb goes once the drag ends", async () => {
  const app = mount(basic);
  await press(app, "oklch");
  await frame();
  const root = app.getByTestId("root");
  const area = app.getByTestId("area");
  const release = capturable(area);
  pointer(area, "pointerdown", 1, 0.5);
  await frame();
  expect(thumb(app)).toEqual([100, 50]);
  expect(root.dataset.outOfGamut).toBe("");
  const value = input(app, "text").value;
  expect(value).toMatch(/^oklch\(0\.5 0\.1\d+ 25\d/);
  release();
  await frame();
  expect(thumb(app)[0]).toBeLessThan(50);
  expect(root.dataset.outOfGamut).toBeUndefined();
  expect(input(app, "text").value).toBe(value);
  // The canvas leaves those colors clear.
  const canvas = app.getByTestId("canvas") as unknown as HTMLCanvasElement;
  const alpha = (x: number, y: number) => canvas.getContext("2d")!.getImageData(x, y, 1, 1).data[3];
  expect([alpha(0, 5), alpha(19, 5)]).toEqual([255, 0]);
});

test("a form reset returns to the default, and the picker's own inputs aren't in the form", async () => {
  const app = mount(basic);
  await app.user.click(app.getByRole("radio", { name: "Sky" }));
  await frame();
  const form = app.getByTestId<HTMLFormElement>("form");
  expect([...new FormData(form).keys()]).toEqual(["color"]);
  expect(sent(app)).toBe("#0ea5e9");
  form.reset();
  await expect.poll(() => sent(app)).toBe("#336699");
  expect(input(app, "text").value).toBe("#336699");
  expect(log(app)).toBe("change #0ea5e9, commit #0ea5e9, change #336699");
});

test("disabled, by itself or its fieldset, nothing changes and nothing is submitted", async () => {
  const app = mount(basic);
  const area = app.getByTestId("area");
  app.getByTestId<HTMLFieldSetElement>("fieldset").disabled = true;
  capturable(area);
  pointer(area, "pointerdown", 0, 0);
  await frame();
  expect(sent(app)).toBe(null);
  app.getByTestId<HTMLFieldSetElement>("fieldset").disabled = false;
  await press(app, "disable");
  pointer(area, "pointerdown", 0, 0);
  await frame();
  expect(sent(app)).toBe(null);
  expect(log(app)).toBe("");
  expect(input(app, "slider").matches(":disabled")).toBe(true);
});

test("read-only, the parts take focus but go back to the color", async () => {
  const app = mount(basic);
  await press(app, "read only");
  const slider = input(app, "slider");
  slider.focus();
  await app.user.keyboard("{ArrowRight}");
  await app.user.click(input(app, "sky"));
  await frame();
  expect([slider.value, input(app, "sky").checked]).toEqual(["210", false]);
  expect(sent(app)).toBe("#336699");
  expect(log(app)).toBe("");
});

test("an owner that refuses a change keeps its color", async () => {
  const app = mount(basic);
  await press(app, "control");
  await app.user.click(input(app, "sky"));
  await frame();
  expect(input(app, "text").value).toBe("#0ea5e9");
  await press(app, "refuse");
  await app.user.click(input(app, "blue"));
  await frame();
  expect(input(app, "text").value).toBe("#0ea5e9");
  expect([input(app, "sky").checked, input(app, "blue").checked]).toEqual([true, false]);
});

test("a drag of a slider that comes back to where it began ends, and the owner's color shows", async () => {
  const app = mount(basic);
  await press(app, "control");
  const slider = input(app, "slider");
  const hue = slider.value;
  slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  const drag = (value: string) => {
    slider.value = value;
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    return frame();
  };
  await drag("250");
  await drag(hue);
  slider.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
  await expect.poll(() => log(app)).toContain("commit");
  await press(app, "red");
  await expect.poll(() => input(app, "text").value).toBe("#ff0000");
});

// Only Chromium can be told to force colors.
test.runIf(server.browser === "chromium")("forced colors leave the value as it is", async () => {
  await forced("active");
  try {
    const app = mount(basic);
    await frame();
    expect(matchMedia("(forced-colors: active)").matches).toBe(true);
    expect(input(app, "slider").value).toBe("210");
  } finally {
    await forced("none");
  }
});

test("disabled during a drag, it shows the owner's color", async () => {
  const app = mount(basic);
  await press(app, "control");
  const area = app.getByTestId("area");
  const release = capturable(area);
  pointer(area, "pointerdown", 0.5, 0.5);
  await frame();
  await press(app, "disable");
  release();
  await press(app, "red");
  await expect.poll(() => input(app, "text").value).toBe("#ff0000");
  await press(app, "disable");
  expect(input(app, "text").value).toBe("#ff0000");
});

test("a gray preset keeps the hue, and Alt with an arrow is the browser's", async () => {
  const app = mount(basic);
  await app.user.click(app.getByTestId("white"));
  await expect.poll(() => input(app, "text").value).toBe("#ffffff");
  expect(input(app, "slider").value).toBe("210");
  const saturation = app.getByRole("slider", { name: "Saturation" });
  const back = new KeyboardEvent("keydown", {
    key: "ArrowLeft",
    altKey: true,
    bubbles: true,
    cancelable: true,
  });
  saturation.dispatchEvent(back);
  expect(back.defaultPrevented).toBe(false);
});
