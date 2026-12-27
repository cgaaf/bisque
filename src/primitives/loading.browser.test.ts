import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import loading from "./fixtures/loading.rx";

test("a debounced text follows once typing pauses", async () => {
  const app = mount(loading);
  const settled = app.getByTestId("settled");
  const seen: (string | null)[] = [];
  new MutationObserver(() => seen.push(settled.textContent)).observe(settled, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  await app.user.type(app.getByLabelText("Search"), "abc");
  expect(settled.textContent).toBe("");
  await expect.poll(() => settled.textContent).toBe("abc");
  expect(seen).toEqual(["abc"]);
});

test("loads pages until the list is a screen longer than its view, then as it is scrolled", async () => {
  const app = mount(loading);
  const loads = () => Number(app.getByTestId("loads").textContent);
  // 2 rows of 40px in 100px, then 4: the end is at 80 and 160, less than the 200 that two screens are.
  await expect.poll(loads).toBe(1);
  await frame();
  await frame();
  // Nothing more while the first page is on its way.
  expect(loads()).toBe(1);
  await app.user.click(app.getByText("Answer"));
  await expect.poll(loads).toBe(2);
  // 6 rows, 240px: far enough.
  await app.user.click(app.getByText("Answer"));
  await new Promise((done) => setTimeout(done, 100));
  expect(loads()).toBe(2);
  app.getByTestId("list").scrollTop = 100;
  await expect.poll(loads).toBe(3);
});
