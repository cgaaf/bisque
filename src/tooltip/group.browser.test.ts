// One tooltip for many triggers.
import { createEffect, createRoot, flush } from "solid-js";
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import group from "./fixtures/group.rx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function setup() {
  const view = mount(group);
  // The real pointer stays where the last test left it.
  await view.user.hover(view.getByTestId("outside"));
  const popup = view.getByTestId("popup");
  const trigger = (name: string) => view.getByRole("button", { name });
  return { ...view, popup, trigger, isShown: () => popup.matches(":popover-open") };
}

test("opens beside the trigger the pointer rests on, and at once for the next", async () => {
  const { trigger, user, popup, isShown } = await setup();
  await user.hover(trigger("Otto"));
  expect(isShown()).toBe(false);
  await expect.poll(isShown).toBe(true);
  expect(popup.textContent).toBe("About Otto");
  expect(trigger("Otto").getAttribute("aria-describedby")).toBe(popup.id);
  await user.hover(trigger("Ines"));
  expect(isShown()).toBe(true);
  expect(popup.textContent).toBe("About Ines");
  const [a, b] = [popup.getBoundingClientRect(), trigger("Ines").getBoundingClientRect()];
  expect(Math.abs(a.top + a.height / 2 - b.top - b.height / 2)).toBeLessThan(1);
  expect(document.querySelectorAll("[data-tooltip-value][data-popup-open]")).toHaveLength(1);
});

test("a pointer that only passes over opens nothing, and leaving closes it", async () => {
  const { trigger, user, isShown, getByTestId } = await setup();
  await user.hover(trigger("Mira"));
  await user.hover(trigger("Otto"));
  await user.hover(getByTestId("outside"));
  await sleep(300);
  expect(isShown()).toBe(false);
  await user.hover(trigger("Mira"));
  await expect.poll(isShown).toBe(true);
  await user.hover(getByTestId("outside"));
  await expect.poll(isShown).toBe(false);
  expect(document.querySelectorAll("[data-tooltip-value][data-popup-open]")).toHaveLength(0);
});

test("opens when an effect moves the focus, as a popover that opens does", async () => {
  const { trigger, user, popup, isShown } = await setup();
  await user.keyboard("{Tab}");
  const end = createRoot((dispose) => {
    createEffect(
      () => "Ines",
      (name) => trigger(name).focus(),
    );
    return dispose;
  });
  flush();
  await expect.poll(isShown).toBe(true);
  expect(popup.textContent).toBe("About Ines");
  end();
});

test("opens on keyboard focus, and Escape closes it", async () => {
  const { trigger, user, popup, isShown } = await setup();
  // So that focus moved by script counts as the keyboard's in every engine.
  await user.keyboard("{Tab}");
  trigger("Ines").focus();
  await expect.poll(isShown).toBe(true);
  expect(popup.textContent).toBe("About Ines");
  await user.keyboard("{Escape}");
  expect(isShown()).toBe(false);
  trigger("Mira").focus();
  await expect.poll(isShown).toBe(true);
  expect(popup.textContent).toBe("About Mira");
});

test("a press closes it, and doesn't open one by the focus it gives", async () => {
  const { trigger, user, isShown } = await setup();
  await user.hover(trigger("Mira"));
  await expect.poll(isShown).toBe(true);
  await user.click(trigger("Mira"));
  expect(isShown()).toBe(false);
  await sleep(300);
  expect(isShown()).toBe(false);
});

test("focus that an action moves there opens it too", async () => {
  const { trigger, user, isShown, popup } = await setup();
  trigger("Focus it, 0").focus();
  await user.keyboard("{Enter}");
  await expect.poll(isShown).toBe(true);
  expect(popup.textContent).toBe("About Mira");
});

test("a trigger keeps its own description, and its mark while its popover is open", async () => {
  const { trigger, user, getByTestId } = await setup();
  const both = trigger("Both");
  await user.click(both);
  expect(both.getAttribute("aria-expanded")).toBe("true");
  await user.hover(getByTestId("outside"));
  await user.hover(both);
  await expect.poll(() => both.getAttribute("aria-describedby")).toMatch(/^hint ./);
  await user.hover(getByTestId("outside"));
  await expect.poll(() => both.getAttribute("aria-describedby")).toBe("hint");
  expect(both.hasAttribute("data-popup-open")).toBe(true);
});
