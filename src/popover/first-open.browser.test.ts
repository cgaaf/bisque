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
    await expect.poll(() => container.querySelector("[data-testid=page]")).not.toBeNull();
    server.manual = true;
    await user.click(getByRole("button", { name: "Reload" }));
    await answered();
    await user.click(getByRole("button", { name }));
    await answered();
    const popup = getByTestId(name.toLowerCase());
    expect(popup.matches(shown)).toBe(true);
    await held();
    release("v2");
    await expect.poll(() => popup.textContent).toContain("Details of v2");
    expect(popup.matches(shown)).toBe(true);
    // The dialog's field, as it would have been focused had it been there at the opening, before the button ahead of it.
    const focused = popup.querySelector("[autofocus]") ?? document.activeElement;
    await expect.poll(() => document.activeElement).toBe(focused);
  });
}

test("an autofocus field in it takes focus when a script opens it", async () => {
  const { getByRole } = mount(firstOpen);
  getByRole("button", { name: "Search" }).click();
  await expect.poll(() => document.activeElement).toBe(getByRole("textbox", { name: "Query" }));
});

test("the same when an action opens it, though its content can only follow the action", async () => {
  const { getByRole, user } = mount(firstOpen);
  await user.click(getByRole("button", { name: "Search from an action" }));
  await expect.poll(() => document.activeElement).toBe(getByRole("textbox", { name: "Late query" }));
});

test("a dialog with autofocus of its own is focused as the browser focuses a plain one", async () => {
  const plain = document.createElement("dialog");
  plain.autofocus = true;
  plain.innerHTML = "<p>Long terms</p><button>Accept</button>";
  document.body.append(plain);
  plain.showModal();
  const focused = document.activeElement?.tagName;
  plain.remove();
  const { getByRole, getByTestId, user } = mount(firstOpen);
  await user.click(getByRole("button", { name: "Terms" }));
  await answered();
  expect(getByTestId<HTMLDialogElement>("terms").open).toBe(true);
  // The dialog in some engines, its first button in Chromium.
  expect(document.activeElement?.tagName).toBe(focused);
});

test("onOpenChange finds the content, in the open dialog", async () => {
  const { getByRole, getByTestId, user } = mount(firstOpen);
  await user.click(getByRole("button", { name: "Find" }));
  await expect.poll(() => getByTestId("found").textContent).toBe("true true");
});
