import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

const select = (app: ReturnType<typeof mount>, name: string) =>
  app.getByRole<HTMLSelectElement>("combobox", { name });
const press = (app: ReturnType<typeof mount>, name: string) =>
  app.user.click(app.getByRole("button", { name }));
const sent = (app: ReturnType<typeof mount>, name: string) =>
  new FormData(app.getByTestId("form") as HTMLFormElement).get(name);

test("controlled: shows the value, reports a choice and follows its owner", async () => {
  const app = mount(basic);
  const size = select(app, "Size");
  expect(size.tagName).toBe("SELECT");
  expect(size.value).toBe("m");
  await app.user.selectOptions(size, "s");
  expect(app.getByTestId("size").textContent).toBe("s");
  expect(size.value).toBe("s");
  await press(app, "Large");
  expect(size.value).toBe("l");
  expect(sent(app, "size")).toBe("l");
});

test("uncontrolled: starts at defaultValue, else at the browser's choice", async () => {
  const app = mount(basic);
  expect(select(app, "Fruit").value).toBe("pear");
  expect(select(app, "Plain").value).toBe("One");
  await app.user.selectOptions(select(app, "Fruit"), "plum");
  expect(app.getByTestId("fruit-changes").textContent).toBe("plum");
  expect(sent(app, "fruit")).toBe("plum");
});

test("a choice its owner refuses goes back", async () => {
  const app = mount(basic);
  await app.user.selectOptions(select(app, "Locked"), "b");
  expect(app.getByTestId("refused").textContent).toBe("1");
  await expect.poll(() => select(app, "Locked").value).toBe("a");
});

test("the value holds while options arrive, change and move", async () => {
  const app = mount(basic);
  const country = select(app, "Country");
  expect(country.selectedIndex).toBe(-1);
  await press(app, "Load");
  await frame();
  expect(country.value).toBe("ca");
  // Its option goes: nothing is selected, and no other option is taken for the owner's value.
  await press(app, "Replace");
  await frame();
  expect(country.selectedIndex).toBe(-1);
  expect(sent(app, "country")).toBeNull();
  await press(app, "Load");
  await frame();
  expect(country.value).toBe("ca");
  await press(app, "Reorder");
  await frame();
  expect(select(app, "Size").value).toBe("m");
});

test("inside a field: labelled, described, named and validated by it", async () => {
  const app = mount(basic);
  const team = select(app, "Team");
  expect(team.name).toBe("team");
  expect(team.getAttribute("aria-describedby")).toBe(app.getByTestId("team-description").id);
  expect(team.hasAttribute("data-filled")).toBe(false);
  await app.user.selectOptions(team, "red");
  expect(team.hasAttribute("data-dirty")).toBe(true);
  expect(team.hasAttribute("data-filled")).toBe(true);
  expect(team.hasAttribute("data-valid")).toBe(true);
  await app.user.selectOptions(team, "");
  expect(app.getByTestId("team-error").textContent).toBe("Choose one");
  expect(team.getAttribute("aria-invalid")).toBe("true");
  expect(select(app, "Role").disabled).toBe(true);
});

test("options that arrive late don't make a field dirty", async () => {
  const app = mount(basic);
  await press(app, "Load");
  await frame();
  expect(select(app, "Arriving").value).toBe("be");
  expect(app.getByTestId("late-root").hasAttribute("data-dirty")).toBe(false);
  expect(app.getByTestId("late-root").hasAttribute("data-filled")).toBe(true);
});

test("a form reset returns an uncontrolled select to its default, reported once, and keeps a controlled one", async () => {
  const app = mount(basic);
  await app.user.selectOptions(select(app, "Fruit"), "plum");
  await app.user.selectOptions(select(app, "Plain"), "Two");
  await app.user.selectOptions(select(app, "Size"), "l");
  await app.user.selectOptions(select(app, "Team"), "red");
  await press(app, "Reset");
  await expect.poll(() => app.getByTestId("fruit-changes").textContent).toBe("plum|pear");
  expect(select(app, "Fruit").value).toBe("pear");
  expect(select(app, "Plain").value).toBe("One");
  expect(select(app, "Size").value).toBe("l");
  expect(select(app, "Team").value).toBe("");
  expect(app.getByTestId("team-root").hasAttribute("data-dirty")).toBe(false);
  expect(app.queryByTestId("team-error")).toBeNull();
});
