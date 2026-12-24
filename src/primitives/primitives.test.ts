import { expect, test, vi } from "vitest";
import { mount } from "../test/mount.ts";
import plain from "./fixtures/plain.rx";

test("selection and focus without virtual rows: single selection, a saved value and a refused change", async () => {
  const { getByTestId, user } = mount(plain);
  const text = (id: string) => getByTestId(id).textContent;
  const row = (key: string) => getByTestId(key);
  // The Tab stop starts on the selected row.
  expect(row("c").tabIndex).toBe(0);
  expect(row("c").getAttribute("aria-selected")).toBe("true");
  await user.click(row("a"));
  expect(text("single")).toBe("a");
  await user.click(row("a"));
  expect(text("changes")).toBe("a");
  // Shift extends nothing where one item is all that can be selected.
  await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
  expect(document.activeElement).toBe(row("c"));
  expect(text("single")).toBe("a");
  await user.keyboard("{Enter}");
  expect(text("single")).toBe("c");
  expect(text("changes")).toBe("a c");
});

test("the arrow keys go round with loop, and keys in a control inside a row are its own", async () => {
  const { getByTestId, getByLabelText, user } = mount(plain);
  getByTestId("d").focus();
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(getByTestId("a"));
  await user.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(getByTestId("d"));
  await user.click(getByLabelText("Note"));
  await user.keyboard("a {Home}");
  expect(document.activeElement).toBe(getByLabelText("Note"));
  expect((getByLabelText("Note") as HTMLInputElement).value).toBe("a ");
});

test("typing goes to the next label that matches, and starts over after a pause", async () => {
  const { getByTestId, user } = mount(plain);
  const now = vi.spyOn(Date, "now").mockReturnValue(10_000);
  getByTestId("a").focus();
  await user.keyboard("d");
  expect(document.activeElement).toBe(getByTestId("d"));
  // The one match is disabled.
  now.mockReturnValue(11_000);
  await user.keyboard("b");
  expect(document.activeElement).toBe(getByTestId("d"));
  now.mockReturnValue(12_000);
  await user.keyboard("c");
  expect(document.activeElement).toBe(getByTestId("c"));
  now.mockRestore();
});

test("a value the owner holds is what's selected, whatever was asked for", async () => {
  const { getByTestId, getByText, user } = mount(plain);
  await user.click(getByText("Toggle b"));
  expect(getByTestId("held").textContent).toBe("x y");
  expect(getByTestId("asked").textContent).toBe("x y b");
  await user.click(getByText("Clear"));
  expect(getByTestId("held").textContent).toBe("x y");
  expect(getByTestId("asked").textContent).toBe("");
});
