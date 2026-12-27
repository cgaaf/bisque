// One popover for many triggers.
/* oxlint-disable no-await-in-loop -- steps, one after another */
import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import group from "./fixtures/group.rx";

function setup() {
  const view = mount(group);
  const popup = view.getByTestId("popup");
  const trigger = (name: string) => view.getByRole("button", { name });
  const isShown = () => popup.matches(":popover-open");
  /** Whether the popup is beside a trigger. */
  const isAt = async (name: string) => {
    await frame();
    await frame();
    const [a, b] = [popup.getBoundingClientRect(), trigger(name).getBoundingClientRect()];
    return Math.abs(a.left - b.right - 8) < 1 && Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 1;
  };
  return { ...view, popup, trigger, isShown, isAt };
}

test("each trigger opens the one popup, beside itself and with its own content", async () => {
  const { trigger, user, popup, isShown, isAt } = setup();
  expect(isShown()).toBe(false);
  for (const name of ["Otto", "Aldo", "Mira"]) {
    await user.click(trigger(name));
    expect(isShown()).toBe(true);
    expect(popup.querySelector("h2")!.textContent).toBe(`About ${name}`);
    expect(await isAt(name)).toBe(true);
    await expect.poll(() => trigger(name).getAttribute("aria-expanded")).toBe("true");
    expect(trigger(name).getAttribute("aria-controls")).toBe(popup.id);
    expect(
      document.querySelectorAll("[aria-expanded=true], [data-popup-open], [aria-controls]"),
    ).toHaveLength(1);
  }
});

test("pressing its trigger again closes it, and once more opens it", async () => {
  const { trigger, user, isShown } = setup();
  for (const open of [true, false, true, false]) {
    await user.click(trigger("Ines"));
    expect(isShown()).toBe(open);
    await expect.poll(() => trigger("Ines").getAttribute("aria-expanded")).toBe(`${open}`);
  }
});

test("from the keyboard: opens, Escape gives focus back, and the next one opens", async () => {
  const { trigger, user, popup, isShown } = setup();
  trigger("Otto").focus();
  await user.keyboard("{Enter}");
  expect(isShown()).toBe(true);
  // The popup follows its trigger in the Tab order.
  await user.keyboard("{Tab}");
  expect(popup.contains(document.activeElement)).toBe(true);
  await user.keyboard("{Escape}");
  expect(isShown()).toBe(false);
  expect(document.activeElement).toBe(trigger("Otto"));
  trigger("Ines").focus();
  await user.keyboard("{Enter}");
  expect(isShown()).toBe(true);
  expect(popup.querySelector("h2")!.textContent).toBe("About Ines");
});

test("a press outside closes it", async () => {
  const { trigger, user, isShown, getByTestId } = setup();
  await user.click(trigger("Otto"));
  await user.click(getByTestId("outside"));
  expect(isShown()).toBe(false);
  await expect.poll(() => document.querySelectorAll("[data-popup-open]").length).toBe(0);
});

test("a trigger that is pressed again tells its value again", async () => {
  const { trigger, user, popup, isShown } = setup();
  await user.click(trigger("Otto"));
  await user.keyboard("{Escape}");
  expect(isShown()).toBe(false);
  await expect.poll(() => trigger("Otto").getAttribute("aria-expanded")).toBe("false");
  await user.click(trigger("Otto"));
  expect(popup.querySelector("h2")!.textContent).toBe("About Otto");
});

test("closes when its trigger is taken out of the page", async () => {
  const { trigger, user, isShown, getByRole } = setup();
  await user.click(trigger("Otto"));
  expect(isShown()).toBe(true);
  getByRole("button", { name: "Drop it" }).click();
  await expect.poll(isShown).toBe(false);
});

test("moves to another trigger from the keyboard too", async () => {
  const { trigger, user, popup, isShown } = setup();
  await user.click(trigger("Otto"));
  trigger("Ines").focus();
  await user.keyboard("{Enter}");
  await frame();
  expect(isShown()).toBe(true);
  expect(popup.querySelector("h2")!.textContent).toBe("About Ines");
  await expect.poll(() => trigger("Ines").getAttribute("aria-expanded")).toBe("true");
  expect(trigger("Otto").getAttribute("aria-expanded")).toBe("false");
});
