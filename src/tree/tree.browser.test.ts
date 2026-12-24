import { expect, test } from "vitest";
import { frame, mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";
import long from "./fixtures/long.rx";

const focused = () => document.activeElement?.getAttribute("data-testid");
const rendered = () => document.querySelectorAll("[role=treeitem]").length;
const keys = () =>
  [...document.querySelectorAll("[role=treeitem]")].map((row) => row.getAttribute("data-testid")).join(" ");
const OPEN = "docs guide locked inner notes empty photos readme";

async function open() {
  const app = mount(basic);
  await frame();
  app.getByTestId("docs").focus();
  const text = (id: string) => app.getByTestId(id).textContent;
  return { ...app, text };
}

test("says what each row is and where it stands", async () => {
  const { getByRole, getByTestId } = await open();
  expect(getByRole("tree", { name: "Files" }).getAttribute("aria-multiselectable")).toBe("true");
  expect(keys()).toBe(OPEN);
  const said = (key: string) =>
    ["level", "posinset", "setsize", "expanded", "selected", "disabled"]
      .map((name) => getByTestId(key).getAttribute(`aria-${name}`))
      .join(" ");
  expect(said("docs")).toBe("1 1 4 true false ");
  expect(said("guide")).toBe("2 1 3 false false ");
  expect(said("locked")).toBe("2 2 3 true false true");
  expect(said("inner")).toBe("3 1 1  false ");
  expect(said("empty")).toBe("1 2 4 false false ");
  expect(getByTestId("inner").style.getPropertyValue("--tree-item-level")).toBe("3");
  expect(document.querySelectorAll("[role=treeitem][tabindex='0']")).toHaveLength(1);
});

test("Right opens and enters, Left leaves and closes", async () => {
  const { user, text } = await open();
  await user.keyboard("{ArrowRight}");
  await expect.poll(focused).toBe("guide");
  await user.keyboard("{ArrowRight}");
  await expect.poll(keys).toBe("docs guide intro setup locked inner notes empty photos readme");
  expect(focused()).toBe("guide");
  await expect.poll(() => text("reported")).toBe("docs locked guide");
  await user.keyboard("{ArrowRight}{ArrowDown}");
  await expect.poll(focused).toBe("setup");
  await user.keyboard("{ArrowRight}");
  expect(focused()).toBe("setup");
  await user.keyboard("{ArrowLeft}");
  await expect.poll(focused).toBe("guide");
  await user.keyboard("{ArrowLeft}");
  await expect.poll(keys).toBe(OPEN);
  // The parent of inner is disabled: Left goes to the one around that.
  await user.keyboard("{ArrowDown}");
  await expect.poll(focused).toBe("inner");
  await user.keyboard("{ArrowLeft}");
  await expect.poll(focused).toBe("docs");
});

test("opening and closing many times over does no work twice", async () => {
  // Solid reports a computation that keeps giving the same result, and the browser tests fail on a report.
  const { user } = await open();
  for (const shown of [4, 8, 4, 8, 4, 8, 4, 8]) {
    // oxlint-disable-next-line no-await-in-loop
    await user.keyboard(shown === 4 ? "{ArrowLeft}" : "{ArrowRight}");
    // oxlint-disable-next-line no-await-in-loop
    await expect.poll(rendered).toBe(shown);
  }
});

test("in a right-to-left page Left and Right change places", async () => {
  const { user, getByTestId } = await open();
  getByTestId("tree").dir = "rtl";
  await user.keyboard("{ArrowLeft}");
  await expect.poll(focused).toBe("guide");
  await user.keyboard("{ArrowRight}");
  await expect.poll(focused).toBe("docs");
});

test("* opens every branch beside the focused one", async () => {
  const { user } = await open();
  await user.keyboard("*");
  await expect.poll(keys).toBe("docs guide locked inner notes empty photos sea readme");
  expect(focused()).toBe("docs");
});

test("Up, Down, Home, End and typing go through the visible rows", async () => {
  const { user } = await open();
  await user.keyboard("{ArrowDown}{ArrowDown}");
  // locked is disabled.
  await expect.poll(focused).toBe("inner");
  await user.keyboard("{End}");
  await expect.poll(focused).toBe("readme");
  await user.keyboard("{Home}");
  await expect.poll(focused).toBe("docs");
  await user.keyboard("no");
  await expect.poll(focused).toBe("notes");
});

test("a press selects, one on the toggle opens or closes instead, and a disabled item does neither", async () => {
  const { user, text, getByTestId } = await open();
  await user.click(getByTestId("notes"));
  await expect.poll(() => text("value")).toBe("notes");
  await user.click(getByTestId("toggle-photos"));
  await expect.poll(keys).toBe("docs guide locked inner notes empty photos sea readme");
  expect(text("value")).toBe("notes");
  getByTestId("toggle-locked").click();
  getByTestId("locked").click();
  await frame();
  expect(keys()).toBe("docs guide locked inner notes empty photos sea readme");
  expect(text("value")).toBe("notes");
  // Where there is nothing to open, the toggle is part of the item.
  await user.click(getByTestId("toggle-readme"));
  await expect.poll(() => text("value")).toBe("notes readme");
  // A range goes over the visible rows.
  await user.click(getByTestId("empty"), { modifiers: ["Shift"] });
  await expect.poll(() => text("value")).toBe("notes readme empty photos sea");
  // What is selected stays so when its branch closes.
  await user.click(getByTestId("toggle-photos"));
  await expect.poll(keys).toBe(OPEN);
  expect(text("value")).toBe("notes readme empty photos sea");
});

test("focus inside a branch goes to it when it closes, whoever closes it", async () => {
  const { user, getByTestId, getByText } = await open();
  getByTestId("notes").focus();
  await frame();
  // By its toggle, without the press that would take focus.
  getByTestId("toggle-docs").click();
  await expect.poll(focused).toBe("docs");
  await user.keyboard("{ArrowRight}");
  await expect.poll(keys).toBe(OPEN);
  getByTestId("inner").focus();
  await frame();
  getByText("Collapse all").click();
  await expect.poll(focused).toBe("docs");
  expect(keys()).toBe("docs empty photos readme");
});

test("when a whole branch is removed with focus in it, the row that takes its place has focus", async () => {
  const { getByTestId, getByText } = await open();
  getByTestId("guide").focus();
  await frame();
  getByText("Remove docs").click();
  await expect.poll(keys).toBe("empty photos readme");
  expect(focused()).toBe("photos");
});

test("a long tree renders the rows in view, and focus still goes to the branch that closes", async () => {
  const { user, getByTestId, getByText } = mount(long);
  await frame();
  expect(getByTestId("tree").scrollHeight).toBe(10100 * 20);
  expect(rendered()).toBeLessThan(20);
  getByTestId("0").focus();
  await user.keyboard("{End}");
  await expect.poll(focused).toBe("99.99");
  // Its place is among its siblings, not in the list.
  expect(document.activeElement?.getAttribute("aria-posinset")).toBe("100");
  expect(document.activeElement?.getAttribute("aria-setsize")).toBe("100");
  // Its shelf isn't rendered: Left reaches it all the same.
  await user.keyboard("{ArrowLeft}");
  await expect.poll(focused).toBe("99");
  await user.keyboard("{End}");
  await expect.poll(focused).toBe("99.99");
  getByText("Collapse all").click();
  await expect.poll(focused).toBe("99");
  await expect.poll(() => getByTestId("tree").scrollHeight).toBe(100 * 20);
  expect(rendered()).toBeLessThan(20);
});
