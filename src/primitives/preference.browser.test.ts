import { afterEach, expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import preference from "./fixtures/preference.rx";

const page = document.documentElement;
const texts = (app: ReturnType<typeof mount>) =>
  app.getAllByRole("button").map((button) => button.textContent);
const inOtherTab = (value: string | null, storageArea = localStorage) =>
  window.dispatchEvent(new StorageEvent("storage", { key: "test-view", newValue: value, storageArea }));

afterEach(() => {
  inOtherTab(null);
  localStorage.removeItem("test-view");
  page.removeAttribute("data-view");
});

test("one value for every component, kept in storage and on the page", async () => {
  const app = mount(preference);
  expect(texts(app)).toEqual(["One: list", "Two: list"]);
  expect(page.getAttribute("data-view")).toBe("list");
  await app.user.click(app.getByText(/One/));
  expect(texts(app)).toEqual(["One: grid", "Two: grid"]);
  expect(page.getAttribute("data-view")).toBe("grid");
  expect(localStorage.getItem("test-view")).toBe("grid");
});

test("follows another tab, and takes a value it doesn't know for the default", async () => {
  const app = mount(preference);
  inOtherTab("grid");
  await expect.poll(() => texts(app)).toEqual(["One: grid", "Two: grid"]);
  // The same event tells of a change to sessionStorage in a frame.
  inOtherTab(null, sessionStorage);
  await frame();
  expect(texts(app)).toEqual(["One: grid", "Two: grid"]);
  inOtherTab("table");
  await expect.poll(() => texts(app)).toEqual(["One: list", "Two: list"]);
});
