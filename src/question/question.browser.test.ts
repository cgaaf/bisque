import { within } from "@testing-library/dom";
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";
import forms from "./fixtures/forms.rx";

type App = ReturnType<typeof mount>;
const input = (app: App, value: string) =>
  within(app.getByTestId(value)).getByRole<HTMLInputElement>(
    app.getByTestId(value).querySelector("[type=radio]") ? "radio" : "checkbox",
  );
const chosen = (app: App, question: string) =>
  [...app.getByTestId(question).querySelectorAll<HTMLInputElement>("input:checked")].map(
    (each) => each.value,
  );
const ruleOut = (app: App, value: string) =>
  within(app.getByTestId(value)).getByRole("button", { name: `Rule out ${value}` });

test("one answer: radios named by their text, in a group named by the question", async () => {
  const app = mount(basic);
  const river = app.getByRole("radiogroup", { name: "Which river?" });
  expect(within(river).getAllByRole("radio")).toHaveLength(3);
  await app.user.click(app.getByText("Mallow"));
  expect(chosen(app, "river")).toEqual(["Mallow"]);
  expect(app.getByTestId("Mallow").hasAttribute("data-checked")).toBe(true);
  await app.user.keyboard("{ArrowDown}");
  expect(chosen(app, "river")).toEqual(["Tansy"]);
  expect(app.getByTestId("Mallow").hasAttribute("data-checked")).toBe(false);
  expect(app.getByTestId("changes").textContent).toBe("Mallow|Tansy");
});

test("several answers: none of these stands alone, and the rest wait once as many are chosen as may be", async () => {
  const app = mount(basic);
  expect(app.getByRole("group", { name: "Which places?" })).toBe(app.getByTestId("places"));
  await app.user.click(input(app, "Pier"));
  await app.user.click(input(app, "None"));
  expect(chosen(app, "places")).toEqual(["None"]);
  await app.user.click(input(app, "Pier"));
  await app.user.click(input(app, "Mill"));
  expect(chosen(app, "places")).toEqual(["Pier", "Mill"]);
  expect(input(app, "Green").disabled).toBe(true);
  expect(app.getByTestId("Green").hasAttribute("data-disabled")).toBe(true);
  expect(input(app, "None").disabled).toBe(false);
  await app.user.click(input(app, "Pier"));
  expect(input(app, "Green").disabled).toBe(false);
  expect(chosen(app, "places")).toEqual(["Mill"]);
});

test("ruling out clears a chosen answer, and choosing one rules it in", async () => {
  const app = mount(basic);
  await app.user.click(input(app, "Elder"));
  await app.user.click(ruleOut(app, "Elder"));
  expect(chosen(app, "river")).toEqual([]);
  expect(ruleOut(app, "Elder").getAttribute("aria-pressed")).toBe("true");
  expect(app.getByTestId("Elder").hasAttribute("data-ruled-out")).toBe(true);
  expect(app.getByTestId("struck").textContent).toBe("Elder");
  await app.user.click(input(app, "Elder"));
  expect(chosen(app, "river")).toEqual(["Elder"]);
  expect(app.getByTestId("Elder").hasAttribute("data-ruled-out")).toBe(false);
  expect(app.getByTestId("struck").textContent).toBe("");
  expect(app.getByTestId("changes").textContent).toBe("Elder||Elder");
});

test("the right answers: each choice has its verdict, described on its input, and nothing changes any more", async () => {
  const app = mount(basic);
  await app.user.click(input(app, "Elder"));
  await app.user.click(input(app, "Pier"));
  await app.user.click(app.getByText("Reveal"));
  const verdict = (value: string) => app.getByTestId(value).getAttribute("data-verdict");
  expect(["Elder", "Mallow", "Tansy"].map(verdict)).toEqual(["incorrect", "missed", null]);
  expect(["Pier", "Mill", "Green"].map(verdict)).toEqual(["correct", "missed", null]);
  expect(app.getByTestId("river").getAttribute("data-verdict")).toBe("incorrect");
  const describedBy = input(app, "Elder").getAttribute("aria-describedby") ?? "";
  expect(document.getElementById(describedBy)?.textContent).toBe("Your answer, incorrect");
  expect(input(app, "Tansy").hasAttribute("aria-describedby")).toBe(false);
  expect(within(app.getByTestId("river")).queryAllByRole("button")).toEqual([]);
  await app.user.click(input(app, "Mallow"));
  await app.user.click(input(app, "Mill"));
  expect(chosen(app, "river")).toEqual(["Elder"]);
  expect(chosen(app, "places")).toEqual(["Pier"]);
  // Hidden again, it can be answered again.
  await app.user.click(app.getByText("Reveal"));
  await app.user.click(input(app, "Mallow"));
  expect(chosen(app, "river")).toEqual(["Mallow"]);
  expect(verdict("Mallow")).toBeNull();
});

test("a form: both kinds can be required, the answers are sent, and a reset clears them", async () => {
  const app = mount(basic);
  await app.user.click(app.getByText("Send"));
  expect(app.getByTestId("river-error").textContent).not.toBe("");
  expect(app.getByTestId("places-error").textContent).not.toBe("");
  expect(document.activeElement).toBe(input(app, "Elder"));
  await app.user.click(input(app, "Tansy"));
  await app.user.click(input(app, "Pier"));
  await app.user.click(input(app, "Mill"));
  expect(app.queryByTestId("river-error")).toBeNull();
  await app.user.click(app.getByText("Send"));
  await expect.poll(() => app.getByTestId("sent").textContent).toBe('Tansy/["Pier","Mill"]');
  await app.user.click(ruleOut(app, "Elder"));
  await app.user.click(app.getByText("Reset"));
  await expect.poll(() => chosen(app, "river")).toEqual([]);
  expect(chosen(app, "places")).toEqual([]);
  expect(app.getByTestId("Elder").hasAttribute("data-ruled-out")).toBe(false);
  expect(app.queryByTestId("river-error")).toBeNull();
  await app.user.click(input(app, "Tansy"));
  expect(chosen(app, "river")).toEqual(["Tansy"]);
});

test("controlled: the owner can refuse an answer; a disabled one can't be chosen", async () => {
  const app = mount(basic);
  await app.user.click(input(app, "Milk"));
  await expect.poll(() => input(app, "Tea").checked).toBe(true);
  expect(input(app, "Milk").checked).toBe(false);
  await app.user.click(input(app, "Coffee"));
  expect(input(app, "Coffee").checked).toBe(true);
  expect(input(app, "Gone").disabled).toBe(true);
});

test("a form without fields: several answers are named, required and reset by the browser's own checkboxes", async () => {
  const app = mount(forms);
  const form = app.getByTestId<HTMLFormElement>("plain");
  form.addEventListener("submit", (event) => event.preventDefault());
  // The first checkbox is asked for, where the browser can show its message.
  await app.user.click(app.getByText("Send plain"));
  expect(document.activeElement).toBe(input(app, "Hill"));
  await app.user.click(input(app, "Lake"));
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).getAll("walks")).toEqual(["Lake"]);
  // As many are ruled out after the reset as before it, but others.
  await app.user.click(ruleOut(app, "Hill"));
  await app.user.click(ruleOut(app, "Lake"));
  await app.user.click(app.getByText("Reset plain"));
  await expect.poll(() => app.getByTestId("struck").textContent).toBe("Hill");
  expect(app.getByTestId("Hill").hasAttribute("data-ruled-out")).toBe(true);
  expect(app.getByTestId("Lake").hasAttribute("data-ruled-out")).toBe(false);
});

test("a form with fields: a reset keeps a default answer, a disabled question asks for nothing, and the kind can change", async () => {
  const app = mount(forms);
  await app.user.click(app.getByText("Reset"));
  await app.user.click(app.getByText("Several"));
  await app.user.click(app.getByText("Send"));
  await expect.poll(() => app.queryByTestId("kind-error")).not.toBeNull();
  expect(app.queryByTestId("bread-error")).toBeNull();
  expect(app.getByTestId("sent").textContent).toBe("");
  await app.user.click(input(app, "Blue"));
  await app.user.click(input(app, "Red"));
  await app.user.click(app.getByText("Send"));
  await expect.poll(() => app.getByTestId("sent").textContent).toBe('["Rye"]/["Blue","Red"]');
  await app.user.click(app.getByText("Several"));
  await app.user.click(app.getByText("Reset"));
  await app.user.click(app.getByText("Send"));
  await expect.poll(() => app.queryByTestId("kind-error")).not.toBeNull();
});

test("a disabled question can't be ruled out; a missed answer past the limit can still be read", async () => {
  const app = mount(forms);
  expect(ruleOut(app, "Ash")).toHaveProperty("disabled", true);
  expect(app.getByTestId("Ash").hasAttribute("data-disabled")).toBe(true);
  expect(input(app, "Four").disabled).toBe(true);
  // One that only waits for the limit can be.
  expect(ruleOut(app, "Four")).toHaveProperty("disabled", false);
  await app.user.click(app.getByText("Show"));
  expect(app.getByTestId("Four").getAttribute("data-verdict")).toBe("missed");
  expect(input(app, "Four").disabled).toBe(false);
});
