// Native selects used against a server (fixtures/async.rx).
import { beforeEach, expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import {
  answered,
  recordWrites,
  refuse,
  release,
  releaseLoads,
  resetServer,
  server,
} from "../test/settings-server.ts";
import fixture from "./fixtures/async.rx";

beforeEach(() => {
  resetServer();
  server.manual = true;
});

test("a value holds until its options have loaded", async () => {
  server.holdLoads = true;
  const { getByRole } = mount(fixture);
  await answered();
  const region = getByRole<HTMLSelectElement>("combobox", { name: "Region" });
  expect(region.length).toBe(0);
  releaseLoads();
  await answered();
  expect(region.length).toBe(3);
  expect(region.value).toBe("west");
});

test("a choice whose value a loading question reads shows at once", async () => {
  const { getByRole, getByTestId, user } = mount(fixture);
  await answered();
  server.holdLoads = true;
  const region = getByRole<HTMLSelectElement>("combobox", { name: "Region" });
  await user.selectOptions(region, "north");
  await answered();
  expect(region.value).toBe("north");
  releaseLoads();
  await answered();
  expect(region.value).toBe("north");
  expect(getByTestId("capital").textContent).toBe("north");
});

test("a choice saved optimistically never shows the old value, and goes back when the save is refused", async () => {
  const { getByRole, user } = mount(fixture);
  await answered();
  const plan = getByRole<HTMLSelectElement>("combobox", { name: "Plan" });
  await user.selectOptions(plan, "pro");
  const writes = recordWrites(plan, "value");
  release("pro");
  await answered();
  expect(plan.value).toBe("pro");
  expect(writes).not.toContain("free");
  await user.selectOptions(plan, "team");
  await answered();
  expect(plan.value).toBe("team");
  refuse("team");
  await answered();
  expect(plan.value).toBe("pro");
});
