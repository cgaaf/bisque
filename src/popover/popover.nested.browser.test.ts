// A popover opened from inside another (fixtures/nested.rx). The browser gives focus back to what had it for the
// first popover of a stack only, so closing the inner one used to leave focus on the body.
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import emptied from "./fixtures/emptied.rx";
import nested from "./fixtures/nested.rx";

async function openBoth() {
  const page = mount(nested);
  await page.user.click(page.getByRole("button", { name: "People" }));
  const trigger = page.getByRole("button", { name: "Remove" });
  await page.user.click(trigger);
  const inner = page.getByTestId("inner");
  const cancel = page.getByRole("button", { name: "Cancel" });
  await expect.poll(() => document.activeElement).toBe(cancel);
  return { ...page, trigger, inner, cancel, outer: page.getByTestId("outer") };
}

test("Escape in the inner popover gives focus back to its trigger", async () => {
  const { user, trigger, inner, outer } = await openBoth();
  await user.keyboard("{Escape}");
  await expect.poll(() => document.activeElement).toBe(trigger);
  expect(inner.matches(":popover-open")).toBe(false);
  expect(outer.matches(":popover-open")).toBe(true);
});

test("a Close button in the inner popover gives focus back to its trigger", async () => {
  const { user, trigger, cancel } = await openBoth();
  await user.click(cancel);
  await expect.poll(() => document.activeElement).toBe(trigger);
});

test("a press on another control closes the inner popover and keeps focus on that control", async () => {
  const { user, inner, getByRole } = await openBoth();
  const next = getByRole("button", { name: "Next" });
  await user.click(next);
  await expect.poll(() => inner.matches(":popover-open")).toBe(false);
  expect(document.activeElement).toBe(next);
});

test("a popover emptied by the change that closes it gives focus back to its trigger", async () => {
  const { user, getByRole } = mount(emptied);
  const trigger = getByRole("button", { name: "Period" });
  await user.click(trigger);
  await user.click(getByRole("button", { name: "Apply December" }));
  await expect.poll(() => document.activeElement).toBe(trigger);
});

test("focus lost long before the popover closes isn't given to its trigger", async () => {
  const { user, getByRole, getByTestId } = mount(nested);
  await user.click(getByRole("button", { name: "People" }));
  const outer = getByTestId("outer");
  const next = getByRole("button", { name: "Next" });
  await user.click(next);
  // A row that is deleted by its own button.
  next.remove();
  expect(document.activeElement).toBe(document.body);
  outer.hidePopover();
  await expect.poll(() => outer.matches(":popover-open")).toBe(false);
  await new Promise((done) => setTimeout(done, 50));
  expect(document.activeElement).toBe(document.body);
});
