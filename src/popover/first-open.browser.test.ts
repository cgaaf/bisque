// The first opening of a popup, which is when its content is built.
import { beforeEach, expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import { answered, held, release, resetServer, server } from "../test/slow-server.ts";
import firstOpen from "./fixtures/first-open.rx";

beforeEach(() => {
  resetServer();
  server.delay = 250;
});

for (const [name, shown] of [
  ["Popover", ":popover-open"],
  ["Menu", ":popover-open"],
  ["Dialog", "[open]"],
] as const) {
  test(`${name}: opens at once while what its content shows is loading again`, async () => {
    const { container, getByRole, getByTestId, user } = mount(firstOpen);
    await expect.poll(() => container.querySelector("output")).not.toBeNull();
    server.manual = true;
    await user.click(getByRole("button", { name: "Reload" }));
    await answered();
    await user.click(getByRole("button", { name }));
    await answered();
    const popup = getByTestId(name.toLowerCase());
    expect(popup.matches(shown)).toBe(true);
    await held();
    release("v2");
    await expect.poll(() => popup.textContent).toBe("Details of v2");
    expect(popup.matches(shown)).toBe(true);
  });
}

test("an autofocus field in it takes focus when a script opens it", async () => {
  const { getByRole } = mount(firstOpen);
  getByRole("button", { name: "Search" }).click();
  await expect.poll(() => document.activeElement).toBe(getByRole("textbox", { name: "Query" }));
});
