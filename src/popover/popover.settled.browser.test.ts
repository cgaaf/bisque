// An `onSettled` of the app around a popover runs once its elements are in the page (fixtures/settled.rx). The popup's
// `ref` was written by an action, which ended the change that was adding them early.
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import settled from "./fixtures/settled.rx";

test("what an app focuses as it opens an editor takes focus", async () => {
  const { user, getByRole } = mount(settled);
  await user.click(getByRole("button", { name: "Edit" }));
  await expect.poll(() => document.activeElement).toBe(getByRole("button", { name: "First" }));
});
