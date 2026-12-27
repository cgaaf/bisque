import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import grid from "./fixtures/grid.rx";

// ant bee cat
// dog eel fox      (eel is disabled)
// gnu
const focused = () => document.activeElement?.getAttribute("data-testid");

/** Presses `keys` one by one from `from`, and says where focus was after each. */
async function path(app: ReturnType<typeof mount>, from: string, keys: string) {
  app.getByTestId(from).focus();
  const went: (string | null | undefined)[] = [];
  for (const key of keys.split(" ")) {
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await app.user.keyboard(`{${key}}`);
    went.push(focused());
  }
  return went.join(" ");
}

test("the arrow keys go to the nearest item in their direction, and stop at the edges", async () => {
  const app = mount(grid);
  expect(await path(app, "ant", "ArrowRight ArrowRight ArrowRight ArrowDown ArrowDown ArrowDown")).toBe(
    "bee cat cat fox gnu gnu",
  );
  // Across the disabled one, in both directions.
  expect(await path(app, "dog", "ArrowRight ArrowLeft ArrowUp ArrowUp ArrowLeft")).toBe(
    "fox dog ant ant ant",
  );
  // Two are as near: the first of them.
  expect(await path(app, "bee", "ArrowDown")).toBe("dog");
});

test("Home and End go to the ends of the row, with Control to those of the list", async () => {
  const app = mount(grid);
  expect(await path(app, "bee", "End Home")).toBe("cat ant");
  app.getByTestId("fox").focus();
  await app.user.keyboard("{Control>}{End}{/Control}");
  expect(focused()).toBe("gnu");
  await app.user.keyboard("{Control>}{Home}{/Control}");
  expect(focused()).toBe("ant");
});

test("right to left, the arrow keys still go where they point", async () => {
  const app = mount(grid);
  await app.user.click(app.getByText("Turn round"));
  expect(await path(app, "ant", "ArrowLeft ArrowLeft ArrowDown ArrowRight")).toBe("bee cat fox dog");
});

test("typing still finds an item, and there is one Tab stop", async () => {
  const app = mount(grid);
  app.getByTestId("ant").focus();
  await app.user.keyboard("f");
  expect(focused()).toBe("fox");
  expect([...document.querySelectorAll("[data-bisque-item][tabindex='0']")]).toEqual([
    app.getByTestId("fox"),
  ]);
});

test("a search field in the list keeps focus while the results change, and ArrowDown goes to the first", async () => {
  const app = mount(grid);
  const field = app.getByLabelText("Search");
  await app.user.click(field);
  await app.user.keyboard("o");
  await expect.poll(() => app.getByTestId("active").textContent).toBe("dog");
  expect(document.activeElement).toBe(field);
  // The keys that move in the list are the field's own while it has focus.
  await app.user.keyboard("{Home}d");
  expect((field as HTMLInputElement).value).toBe("do");
  await app.user.keyboard("{Shift>}{ArrowDown}{/Shift}");
  expect(document.activeElement).toBe(field);
  await app.user.keyboard("{ArrowDown}");
  expect(focused()).toBe("dog");
  await expect.poll(() => app.getByTestId("moved").textContent).toBe("field dog");
});

test("a key that something else has a use for moves nothing", async () => {
  const app = mount(grid);
  const range = app.getByLabelText("Size") as HTMLInputElement;
  range.focus();
  await app.user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(range);
  expect(range.value).toBe("4");
  // The item's own handler prevented it.
  expect(await path(app, "gnu", "ArrowUp")).toBe("gnu");

  const field = app.getByLabelText("Search");
  field.focus();
  const composing = { key: "ArrowDown", isComposing: true, bubbles: true, cancelable: true };
  expect(field.dispatchEvent(new KeyboardEvent("keydown", composing))).toBe(true);
  expect(document.activeElement).toBe(field);
});
