import { within } from "@testing-library/dom";
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const group = (app: App, name: string) => within(app.getByRole("radiogroup", { name }));
const radio = (app: App, name: string, label: string) =>
  group(app, name).getByRole<HTMLInputElement>("radio", { name: label });
const checked = (app: App, name: string) =>
  group(app, name)
    .getAllByRole<HTMLInputElement>("radio")
    .filter((input) => input.checked)
    .map((input) => input.value)
    .join();
const fills = (app: App, prefix: string) =>
  app
    .getAllByTestId(new RegExp(`^${prefix}-\\d$`))
    .map((star) => star.style.getPropertyValue("--rating-fill"));

test("a radio per star, named by its score, in the field's group; the stars up to it fill", async () => {
  const app = mount(basic);
  expect(
    group(app, "Stay")
      .getAllByRole("radio")
      .map((input) => input.getAttribute("aria-label")),
  ).toEqual(["1 star", "2 stars", "3 stars", "4 stars", "5 stars"]);
  await app.user.click(radio(app, "Stay", "3 stars"));
  expect(checked(app, "Stay")).toBe("3");
  expect(fills(app, "stay")).toEqual(["1", "1", "1", "0", "0"]);
  expect(app.getByTestId("stay-3").hasAttribute("data-filled")).toBe(true);
  expect(app.getByTestId("stay-4").hasAttribute("data-filled")).toBe(false);
  await app.user.keyboard("{ArrowRight}");
  expect(checked(app, "Stay")).toBe("4");
  expect(app.getByTestId("changes").textContent).toBe("3|4");
});

test("the stars preview the score under the pointer and go back when it leaves", async () => {
  const app = mount(basic);
  await app.user.click(radio(app, "Stay", "2 stars"));
  await app.user.hover(radio(app, "Stay", "4 stars"));
  expect(fills(app, "stay")).toEqual(["1", "1", "1", "1", "0"]);
  expect(app.getByTestId("stay-4").hasAttribute("data-highlighted")).toBe(true);
  expect(checked(app, "Stay")).toBe("2");
  await app.user.hover(app.getByText("Send"));
  expect(fills(app, "stay")).toEqual(["1", "1", "0", "0", "0"]);
  expect(app.getByTestId("stay-2").hasAttribute("data-highlighted")).toBe(false);
  await app.user.hover(radio(app, "Halves", "3 stars"));
  expect(fills(app, "half")).toEqual(["1", "1", "0.5"]);
});

test("deselectable: a press on the checked star, or Space on it, clears the score", async () => {
  const app = mount(basic);
  await app.user.click(radio(app, "Stay", "4 stars"));
  await app.user.click(radio(app, "Stay", "4 stars"));
  expect(checked(app, "Stay")).toBe("");
  expect(fills(app, "stay")).toEqual(["0", "0", "0", "0", "0"]);
  await app.user.keyboard(" ");
  expect(checked(app, "Stay")).toBe("4");
  await app.user.keyboard(" ");
  expect(checked(app, "Stay")).toBe("");
  expect(app.getByTestId("changes").textContent).toBe("4|null|4|null");
});

test("a form: required blocks an empty one, the score is sent, a reset clears it", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("Send"));
  expect(app.getByTestId("sent").textContent).toBe("");
  await app.user.click(radio(app, "Stay", "5 stars"));
  await app.user.click(app.getByText("Send"));
  expect(app.getByTestId("sent").textContent).toBe("5");
  await app.user.click(app.getByText("Reset"));
  await expect.poll(() => fills(app, "stay")).toEqual(["0", "0", "0", "0", "0"]);
  expect(app.getByTestId("changes").textContent).toBe("5|null");
});

test("half stars: each half is a radio, and the first half picks the half score", async () => {
  const app = mount(basic);
  expect(checked(app, "Halves")).toBe("2.5");
  expect(fills(app, "half")).toEqual(["1", "1", "0.5"]);
  expect(app.getByTestId("half-3").hasAttribute("data-partial")).toBe(true);
  await app.user.click(app.getByTestId("half-2"), { position: { x: 8, y: 20 } });
  expect(checked(app, "Halves")).toBe("1.5");
  await app.user.click(app.getByTestId("half-2"), { position: { x: 32, y: 20 } });
  expect(checked(app, "Halves")).toBe("2");
});

test("read-only: one image named with the score, showing any fraction", async () => {
  const app = mount(basic);
  const average = app.getByRole("img", { name: "Rated 4.2 out of 5" });
  expect(average).toBe(app.getByTestId("average"));
  expect(average.querySelector("input")).toBeNull();
  expect(average.hasAttribute("aria-required")).toBe(false);
  expect(Number(fills(app, "average")[4])).toBeCloseTo(0.2);
  await app.user.click(app.getByText("Lock"));
  expect(app.getByRole("img", { name: "Halves: 2.5 stars" }).hasAttribute("data-readonly")).toBe(true);
  await app.user.click(app.getByText("Lock"));
  expect(checked(app, "Halves")).toBe("2.5");
});

test("read-only in a field: the label and the score name it, and the radios it had don't count", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("Send"));
  expect(app.getByTestId("stay-field").hasAttribute("data-invalid")).toBe(true);
  await app.user.click(radio(app, "Stay", "4 stars"));
  await app.user.click(app.getByText("Lock stay"));
  expect(app.getByRole("img", { name: "Stay 4 stars" })).toBe(app.getByTestId("stay"));
  await app.user.click(app.getByText("Send"));
  expect(app.getByTestId("sent").textContent).toBe("4");
  expect(app.getByTestId("stay-field").hasAttribute("data-invalid")).toBe(false);
});

test("a disabled rating doesn't preview", async () => {
  const app = mount(basic);
  await app.user.hover(app.getByTestId("closed-3"));
  expect(fills(app, "closed")).toEqual(["1", "0", "0"]);
});

test("controlled: the owner can refuse a score, and clear it", async () => {
  const app = mount(basic);
  await app.user.click(radio(app, "Owned", "1 star"));
  expect(checked(app, "Owned")).toBe("2");
  await app.user.click(radio(app, "Owned", "3 stars"));
  expect(app.getByTestId("owned").textContent).toBe("3");
  await app.user.click(app.getByText("Clear"));
  expect(checked(app, "Owned")).toBe("");
});
