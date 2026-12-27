// Table in Chromium, Firefox and WebKit. What the rows are is tested without a browser, in
// ../internal/impl/table.test.ts; this is what a person does to them.
import { expect, onTestFinished, test, vi } from "vitest";
import { createApp } from "@reactivescript/runtime";
import { mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";
import tree from "./fixtures/features.rx";
import pinned from "./fixtures/pinned.rx";
import scrolling from "./fixtures/scrolling.rx";
import sideways from "./fixtures/sideways.rx";

function setup() {
  const view = mount(basic);
  const names = () =>
    [...view.container.querySelectorAll("tbody tr")].map(
      (row) => row.querySelector("td:nth-child(2)")!.textContent,
    );
  const header = (name: string) => view.getByRole("columnheader", { name });
  const box = (name: string) => view.getByRole("checkbox", { name }) as HTMLInputElement;
  return { ...view, names, header, box };
}

test("renders the first page with native table semantics", () => {
  const { names, getAllByRole, header } = setup();
  expect(names()).toEqual(["Mira", "Otto", "Ines"]);
  // The header row and three body rows; four columns.
  expect(getAllByRole("row")).toHaveLength(4);
  expect(getAllByRole("columnheader")).toHaveLength(4);
  expect(header("Name").getAttribute("scope")).toBe("col");
  expect(header("Name").hasAttribute("aria-sort")).toBe(false);
});

test("the sort trigger cycles ascending, descending, unsorted", async () => {
  const { names, header, getByRole, user } = setup();
  const trigger = getByRole("button", { name: "Name" });
  await user.click(trigger);
  expect(names()).toEqual(["Aldo", "Bea", "Ines"]);
  expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
  expect(trigger.getAttribute("data-sorted")).toBe("asc");
  await user.click(trigger);
  expect(names()).toEqual(["Otto", "Mira", "Ines"]);
  expect(header("Name").getAttribute("aria-sort")).toBe("descending");
  await user.click(trigger);
  expect(names()).toEqual(["Mira", "Otto", "Ines"]);
  expect(header("Name").hasAttribute("aria-sort")).toBe(false);
});

test("the sort trigger works from the keyboard, and Shift adds a column", async () => {
  const { names, header, getByRole, user } = setup();
  getByRole("button", { name: "Team" }).focus();
  await user.keyboard("{Enter}");
  expect(names()).toEqual(["Mira", "Ines", "Bea"]);
  await user.click(getByRole("button", { name: "Age" }), { modifiers: ["Shift"] });
  expect(names()).toEqual(["Bea", "Ines", "Mira"]);
  expect(header("Team").getAttribute("aria-sort")).toBe("ascending");
  expect(header("Age").getAttribute("aria-sort")).toBe("ascending");
  expect(getByRole("button", { name: "Age" }).getAttribute("data-sort-place")).toBe("2");
});

test("a row keeps its element when the rows are sorted", async () => {
  const { getByTestId, getByRole, user } = setup();
  const row = getByTestId("c");
  await user.click(getByRole("button", { name: "Name" }));
  expect(getByTestId("c")).toBe(row);
});

test("selecting rows", async () => {
  const { box, getByTestId, user } = setup();
  const all = box("Select all rows");
  await user.click(box("Select Otto"));
  expect(box("Select Otto").checked).toBe(true);
  expect(getByTestId("b").hasAttribute("data-selected")).toBe(true);
  expect(getByTestId("count").textContent).toBe("1");
  expect(all.indeterminate).toBe(true);
  expect(all.checked).toBe(false);

  await user.click(all);
  expect(getByTestId("count").textContent).toBe("5");
  expect(all.checked).toBe(true);
  expect(all.indeterminate).toBe(false);
  await user.click(all);
  expect(getByTestId("count").textContent).toBe("0");
  expect(box("Select Otto").checked).toBe(false);
});

test("Shift selects the range from the last row pressed", async () => {
  const { box, getByTestId, user } = setup();
  await user.click(box("Select Mira"));
  await user.click(box("Select Ines"), { modifiers: ["Shift"] });
  expect(getByTestId("count").textContent).toBe("3");
  expect(box("Select Otto").checked).toBe(true);
});

test("a selection checkbox works from the keyboard", async () => {
  const { box, getByTestId, user } = setup();
  box("Select Mira").focus();
  await user.keyboard(" ");
  expect(getByTestId("count").textContent).toBe("1");
  expect(box("Select Mira").checked).toBe(true);
});

test("the search looks in the columns that allow it and goes back to the first page", async () => {
  const { names, getByRole, user } = setup();
  await user.click(getByRole("button", { name: "Next" }));
  expect(names()).toEqual(["Aldo", "Bea"]);
  await user.fill(getByRole("searchbox", { name: "Search" }), "o");
  await expect.poll(names).toEqual(["Mira", "Otto", "Ines"]);
  await user.fill(getByRole("searchbox", { name: "Search" }), "ot");
  await expect.poll(names).toEqual(["Otto"]);
  // Age is left out of the search.
  await user.fill(getByRole("searchbox", { name: "Search" }), "41");
  await expect.poll(names).toEqual([]);
  await user.clear(getByRole("searchbox", { name: "Search" }));
  await expect.poll(names).toEqual(["Mira", "Otto", "Ines"]);
});

test("a column filter keeps the rows its column matches, and the input keeps what is typed", async () => {
  const { names, getByRole, user } = setup();
  const input = getByRole("textbox", { name: "Team filter" }) as HTMLInputElement;
  await user.click(input);
  await user.keyboard("sou");
  await expect.poll(names).toEqual(["Otto", "Aldo"]);
  expect(input.value).toBe("sou");
  expect(input.hasAttribute("data-filtered")).toBe(true);
});

test("hiding a column removes its header and cells", async () => {
  const { getAllByRole, getByRole, getByTestId, user } = setup();
  await user.click(getByRole("checkbox", { name: "Show age" }));
  expect(getAllByRole("columnheader")).toHaveLength(3);
  expect(getByTestId("a").querySelectorAll("td")).toHaveLength(3);
  await user.click(getByRole("checkbox", { name: "Show age" }));
  expect(getAllByRole("columnheader")).toHaveLength(4);
});

test("pagination follows the table's pages", async () => {
  const { names, getByRole, user } = setup();
  // The root's attributes are passed on to the <nav>.
  expect(getByRole("navigation", { name: "Pages of people" }).className).toBe("pager");
  const previous = getByRole("button", { name: "Previous" }) as HTMLButtonElement;
  const next = getByRole("button", { name: "Next" }) as HTMLButtonElement;
  expect(previous.disabled).toBe(true);
  await user.click(next);
  expect(names()).toEqual(["Aldo", "Bea"]);
  expect(next.disabled).toBe(true);
  await user.click(previous);
  expect(names()).toEqual(["Mira", "Otto", "Ines"]);
});

test("the table follows data held in a source: a removed row, and a changed field", async () => {
  const { names, getByRole, getByTestId, user } = setup();
  const otto = getByTestId("b");
  await user.click(getByRole("button", { name: "Age Otto" }));
  expect(getByTestId("b").querySelector("td:last-child")!.textContent).toBe("99");
  expect(getByTestId("b")).toBe(otto);
  await user.click(getByRole("button", { name: "Remove Mira" }));
  expect(names()).toEqual(["Otto", "Ines", "Aldo"]);
  expect(getByTestId("b")).toBe(otto);
});

function features() {
  const view = mount(tree);
  const ids = () =>
    [...view.container.querySelectorAll("tbody tr")].map((row) => row.getAttribute("data-testid"));
  return { ...view, ids };
}

test("controlled sorting held in a source: the handler gets the value, and the owner decides", async () => {
  const { ids, getByRole, getByTestId, user } = features();
  expect(ids()).toEqual(["docs", "src", "readme"]);
  expect(getByRole("columnheader", { name: /Size/ }).getAttribute("aria-sort")).toBe("descending");
  await user.click(getByRole("button", { name: "Name" }));
  await expect.poll(() => getByTestId("log").textContent).toBe("name:asc");
  await expect.poll(ids).toEqual(["docs", "readme", "src"]);
  // A source written from outside reaches the table, though the source is the same store throughout.
  await user.click(getByRole("button", { name: "Clear sorting" }));
  expect(ids()).toEqual(["src", "docs", "readme"]);
  // An owner that doesn't write the new state keeps the table where it was.
  await user.click(getByRole("button", { name: "Refuse" }));
  await user.click(getByRole("button", { name: "Size" }));
  await expect.poll(() => getByTestId("log").textContent).toBe("size:asc");
  expect(ids()).toEqual(["src", "docs", "readme"]);
  expect(getByRole("columnheader", { name: /Size/ }).hasAttribute("aria-sort")).toBe(false);
});

test("the expand trigger shows and hides sub-rows", async () => {
  const { ids, getByRole, getByTestId, user } = features();
  const trigger = getByRole("button", { name: "Toggle src" }) as HTMLButtonElement;
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await user.click(trigger);
  expect(ids()).toEqual(["docs", "src", "src/b", "src/a", "readme"]);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(getByTestId("src").hasAttribute("data-expanded")).toBe(true);
  expect(getByTestId("src/a").getAttribute("data-depth")).toBe("1");
  trigger.focus();
  await user.keyboard("{Enter}");
  expect(ids()).toEqual(["docs", "src", "readme"]);
  // A row with nothing under it.
  const leaf = getByRole("button", { name: "Toggle readme.md" }) as HTMLButtonElement;
  expect(leaf.disabled).toBe(true);
  expect(leaf.hasAttribute("aria-expanded")).toBe(false);
});

test("selecting a parent selects its sub-rows, and some of them makes it mixed", async () => {
  const { getByRole, user } = features();
  await user.click(getByRole("button", { name: "Toggle src" }));
  const parent = getByRole("checkbox", { name: "Select src" }) as HTMLInputElement;
  const child = getByRole("checkbox", { name: "Select a.ts" }) as HTMLInputElement;
  await user.click(parent);
  expect(child.checked).toBe(true);
  await user.click(child);
  expect(child.checked).toBe(false);
  await expect.poll(() => parent.indeterminate).toBe(true);
});

test("the resizer is a separator that resizes from the keyboard, within the column's limits", async () => {
  const { container, getByRole, user } = features();
  const handle = getByRole("separator", { name: "Resize Name" });
  const width = () => getByRole("columnheader", { name: /Name/ }).getBoundingClientRect().width;
  expect(handle.getAttribute("aria-valuenow")).toBe("200");
  expect(handle.getAttribute("aria-valuemin")).toBe("100");
  expect(handle.getAttribute("aria-valuemax")).toBe("300");
  expect(handle.style.touchAction).toBe("none");
  const size = container.querySelector("col:last-child")!;
  handle.focus();
  await user.keyboard("{ArrowRight}");
  expect(handle.getAttribute("aria-valuenow")).toBe("210");
  // The other column had no width of its own; it keeps the one it had on the page.
  expect((size as HTMLElement).style.width).not.toBe("");
  await user.keyboard("{ArrowLeft}{ArrowLeft}");
  expect(handle.getAttribute("aria-valuenow")).toBe("190");
  await user.keyboard("{End}{ArrowRight}");
  expect(handle.getAttribute("aria-valuenow")).toBe("300");
  await user.keyboard("{Home}");
  expect(handle.getAttribute("aria-valuenow")).toBe("100");
  expect(width()).toBeLessThan(200);
});

/** Presses the handle and moves the pointer; dispatched, so the drag is the same in all three engines. */
function drag(handle: HTMLElement, by: number) {
  const send = (type: string, x: number) =>
    handle.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }));
  send("pointerdown", 100);
  send("pointermove", 100 + by);
  return { drop: () => send("pointerup", 100 + by) };
}

test("dragging the resizer resizes the column, and Escape puts it back", async () => {
  const { getByRole, user } = features();
  const handle = getByRole("separator", { name: "Resize Name" });
  const { drop } = drag(handle, 40);
  await expect.poll(() => handle.getAttribute("aria-valuenow")).toBe("240");
  expect(handle.hasAttribute("data-resizing")).toBe(true);
  drop();
  await expect.poll(() => handle.hasAttribute("data-resizing")).toBe(false);
  expect(handle.getAttribute("aria-valuenow")).toBe("240");
  drag(handle, 30);
  await expect.poll(() => handle.getAttribute("aria-valuenow")).toBe("270");
  await user.keyboard("{Escape}");
  expect(handle.getAttribute("aria-valuenow")).toBe("240");
});

test("a double click fits the column to its widest cell", async () => {
  const { container, getByRole, user } = features();
  const handle = getByRole("separator", { name: "Resize Size" });
  expect(handle.getAttribute("aria-disabled")).toBe("true");
  const name = getByRole("separator", { name: "Resize Name" });
  await user.dblClick(name);
  const fitted = Number(name.getAttribute("aria-valuenow"));
  expect(fitted).toBeGreaterThan(100);
  expect(fitted).toBeLessThan(300);
  const cells = [...container.querySelectorAll("td[data-column=name]")];
  expect(cells.filter((cell) => cell.scrollWidth > cell.clientWidth)).toEqual([]);
  // The same from a column that is too wide.
  await user.keyboard("{Shift>}{ArrowRight}{/Shift}{Enter}");
  expect(name.getAttribute("aria-valuenow")).toBe(`${fitted}`);
});

test("fitting the column that makes its rows tall leaves the table where it was scrolled", async () => {
  const style = document.createElement("style");
  style.textContent = "td[data-column=name] { height: 90px }";
  document.head.append(style);
  onTestFinished(() => style.remove());
  const { container, getByRole } = features();
  const box = container.querySelector("table")!.parentElement!;
  Object.assign(box.style, { height: "150px", overflow: "auto" });
  box.scrollTop = 1000;
  const { scrollTop } = box;
  expect(scrollTop).toBeGreaterThan(100);
  getByRole("separator", { name: "Resize Name" }).dispatchEvent(
    new MouseEvent("dblclick", { bubbles: true }),
  );
  expect(box.scrollTop).toBe(scrollTop);
});

test("a column that can't be resized has a disabled handle, and a pinned column says where it is pinned", () => {
  const { getByRole } = features();
  const handle = getByRole("separator", { name: "Resize Size" });
  expect(handle.hasAttribute("tabindex")).toBe(false);
  const name = getByRole("columnheader", { name: /Name/ });
  expect(name.getAttribute("data-pinned")).toBe("start");
  expect(name.style.getPropertyValue("--column-offset")).toBe("0px");
  // The app's own style and the column's are both there.
  expect(name.style.color).toBe("teal");
});

function scrolled() {
  const view = mount(scrolling);
  const scroller = view.getByTestId("scroller");
  const rows = () => [...view.container.querySelectorAll<HTMLElement>("tr[data-row]")];
  /** What the box shows is all rows: nothing blank between the header and the bottom edge. */
  const filled = () => {
    const box = scroller.getBoundingClientRect();
    const [first, last] = [rows()[0], rows().at(-1)!].map((row) => row.getBoundingClientRect());
    return (
      first.top <= box.top + 31 &&
      (last.bottom >= box.bottom - 1 || rows().at(-1)!.dataset.row === "item-9999")
    );
  };
  const cell = (row: number, column: string) =>
    view.container.querySelector<HTMLElement>(`[data-row="item-${row}"] > [data-column="${column}"]`);
  const text = () => view.getByTestId("text").textContent;
  return { ...view, scroller, rows, filled, cell, text };
}

test("only the rows in view are rendered, and the scrollbar is that of all of them", async () => {
  const { scroller, rows, filled, getByRole } = scrolled();
  await expect.poll(() => rows().length).toBeGreaterThan(9);
  expect(rows().length).toBeLessThan(30);
  expect(scroller.scrollHeight).toBe(10_000 * 30 + 30);
  const grid = getByRole("grid", { name: "Items" });
  expect(grid.getAttribute("aria-rowcount")).toBe("10001");
  expect(rows()[0].getAttribute("aria-rowindex")).toBe("2");
  // oxlint-disable no-await-in-loop -- one place after the other
  for (const top of [90, 4321, 150_000, 299_999, 12, 0]) {
    scroller.scrollTop = top;
    await expect.poll(filled).toBe(true);
    expect(rows().length).toBeLessThan(30);
    expect(scroller.scrollHeight).toBe(10_000 * 30 + 30);
  }
});

test("a row of another height is measured, and the rows after it move with it", async () => {
  const { scroller, getByRole, user, filled } = scrolled();
  await user.click(getByRole("button", { name: "Details of Item 2" }));
  await expect.poll(() => scroller.scrollHeight).toBe(10_000 * 30 + 30 + 120);
  // Out of view, its details still count.
  scroller.scrollTop = 60_000;
  await expect.poll(filled).toBe(true);
  expect(scroller.scrollHeight).toBe(10_000 * 30 + 30 + 120);
  scroller.scrollTop = 0;
  await expect.poll(filled).toBe(true);
  await user.click(getByRole("button", { name: "Details of Item 2" }));
  await expect.poll(() => scroller.scrollHeight).toBe(10_000 * 30 + 30);
});

test("fewer rows than it was scrolled past: the last ones are shown", async () => {
  const { scroller, rows, filled, getByRole, user } = scrolled();
  scroller.scrollTop = 200_000;
  await expect.poll(filled).toBe(true);
  await user.click(getByRole("button", { name: "Keep twenty" }));
  await expect.poll(() => rows().at(-1)?.dataset.row).toBe("item-19");
  expect(scroller.scrollHeight).toBe(20 * 30 + 30);
});

test("a control keeps focus when its row is scrolled out of view", async () => {
  const { scroller, getByRole, filled } = scrolled();
  await expect.poll(filled).toBe(true);
  const button = getByRole("button", { name: "Details of Item 3" });
  button.focus({ preventScroll: true });
  scroller.scrollTop = 90_000;
  await expect.poll(filled).toBe(false);
  expect(document.activeElement).toBe(button);
  expect(scroller.scrollHeight).toBe(10_000 * 30 + 30);
  button.blur();
  await expect.poll(filled).toBe(true);
});

test("scrollTo shows a row that isn't rendered", async () => {
  const { cell, getByRole, user, scroller } = scrolled();
  await user.click(getByRole("button", { name: "Show 5000" }));
  await expect.poll(() => cell(5000, "name")).not.toBeNull();
  const [row, box] = [cell(5000, "name")!, scroller].map((element) => element.getBoundingClientRect());
  expect(row.bottom).toBeLessThanOrEqual(box.bottom + 1);
  expect(row.top).toBeGreaterThanOrEqual(box.top + 29);
});

test("scrollTo shows a row whole when the rows are taller than was said", async () => {
  const style = document.createElement("style");
  style.textContent = "td[data-column=name] { line-height: 49px }";
  document.head.append(style);
  onTestFinished(() => style.remove());
  const { cell, getByRole, user, scroller } = scrolled();
  await user.click(getByRole("button", { name: "Show 5000" }));
  const box = scroller.getBoundingClientRect();
  await expect
    .poll(() => cell(5000, "name")?.getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(box.bottom + 1);
  expect(cell(5000, "name")!.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top + 29);
});

test("cells of rows with the same value are joined, from the first row in view", async () => {
  const { cell, rows, scroller, filled } = scrolled();
  await expect.poll(filled).toBe(true);
  expect(cell(0, "shelf")!.getAttribute("rowspan")).toBe("5");
  expect(cell(1, "shelf")).toBeNull();
  expect(cell(5, "shelf")!.textContent).toBe("Shelf 1");
  scroller.scrollTop = 30 * 1002;
  await expect.poll(filled).toBe(true);
  const first = rows()[0];
  const number = Number(first.dataset.row!.slice(5));
  expect(first.querySelector("[data-column=shelf]")!.textContent).toBe(`Shelf ${Math.floor(number / 5)}`);
});

test("cells: one Tab stop, the arrow keys move, and Shift selects", async () => {
  const { cell, getByRole, getByTestId, text, user } = scrolled();
  await expect.poll(() => cell(0, "name")).not.toBeNull();
  const stops = () => [...getByRole("grid").querySelectorAll<HTMLElement>("td[tabindex='0']")];
  expect(stops()).toEqual([cell(0, "shelf")]);
  getByRole("button", { name: "Details of Item 0" }).focus();
  await user.keyboard("{Tab}{ArrowRight}");
  expect(document.activeElement).toBe(cell(0, "name"));
  expect(stops()).toEqual([cell(0, "name")]);
  await user.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).toBe(getByRole("button", { name: "Details of Item 0" }));
  await user.keyboard("{Tab}");
  expect(document.activeElement).toBe(cell(0, "name"));
  await user.keyboard("{ArrowDown}{ArrowRight}");
  expect(document.activeElement).toBe(cell(1, "count"));
  expect(text()).toBe("919");
  await user.keyboard("{Shift>}{ArrowDown}{ArrowLeft}{/Shift}");
  expect(text()).toBe("Item 1\t919\nItem 2\t838");
  expect(getByTestId("count").textContent).toBe("4");
  expect(cell(2, "count")!.getAttribute("aria-selected")).toBe("true");
  expect(cell(3, "count")!.getAttribute("aria-selected")).toBe("false");
  // To the last row, which wasn't rendered.
  await user.keyboard("{Control>}{ArrowDown}{/Control}");
  await expect.poll(() => cell(9999, "name")).not.toBeNull();
  expect(document.activeElement).toBe(cell(9999, "name"));
  await user.keyboard("{Escape}");
  expect(getByTestId("count").textContent).toBe("1");
});

const press = (type: string, target: Element, init: MouseEventInit = {}) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init }));

test("cells: a drag selects, Ctrl adds, and copying gives what a spreadsheet pastes", async () => {
  const { cell, getByTestId, text, user } = scrolled();
  await expect.poll(() => cell(3, "count")).not.toBeNull();
  press("mousedown", cell(1, "name")!);
  press("mouseover", cell(3, "count")!);
  press("mouseup", cell(3, "count")!);
  // The drag is over.
  press("mouseover", cell(6, "count")!);
  await expect.poll(() => getByTestId("count").textContent).toBe("6");
  await user.click(cell(5, "count")!, { modifiers: ["Control"] });
  expect(getByTestId("count").textContent).toBe("7");
  expect(text()).toBe("Item 1\t919\nItem 2\t838\nItem 3\t757\n595");
  const copied = new DataTransfer();
  const event = new ClipboardEvent("copy", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: copied });
  cell(5, "count")!.dispatchEvent(event);
  expect(copied.getData("text/plain")).toBe(text());
  expect(event.defaultPrevented).toBe(true);
});

test("cells: a joined cell is one place for the keyboard, and part of what is selected", async () => {
  const { cell, getByTestId, text, user } = scrolled();
  await expect.poll(() => cell(6, "name")).not.toBeNull();
  cell(0, "shelf")!.focus();
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(cell(5, "shelf"));
  await user.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(cell(0, "shelf"));
  // Into it from a row that it covers, whose place the selection keeps.
  await user.click(cell(2, "name")!);
  await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
  expect(document.activeElement).toBe(cell(0, "shelf"));
  expect(getByTestId("count").textContent).toBe("2");
  expect(text()).toBe("Shelf 0\tItem 2");
  expect(cell(0, "shelf")!.getAttribute("aria-selected")).toBe("true");
  expect(cell(0, "shelf")!.hasAttribute("data-active")).toBe(true);
});

test("a joined cell ends at a row whose details are open, so the columns stay in line", async () => {
  const { cell, getByRole, user } = scrolled();
  await user.click(getByRole("button", { name: "Details of Item 2" }));
  await expect.poll(() => cell(3, "shelf")).not.toBeNull();
  const left = (row: number) => cell(row, "name")!.getBoundingClientRect().left;
  expect([1, 2, 3, 4, 5].map(left)).toEqual([1, 2, 3, 4, 5].map(() => left(0)));
});

test("Escape is left to others once a single cell is selected", async () => {
  const { cell, user } = scrolled();
  await expect.poll(() => cell(1, "name")).not.toBeNull();
  const handled: boolean[] = [];
  const listen = (event: KeyboardEvent) => {
    if (event.key === "Escape") handled.push(event.defaultPrevented);
  };
  addEventListener("keydown", listen);
  await user.click(cell(0, "name")!);
  await user.keyboard("{Shift>}{ArrowDown}{/Shift}{Escape}{Escape}");
  removeEventListener("keydown", listen);
  expect(handled).toEqual([true, false]);
});

test("in a box that scrolls sideways only, the page's view decides which rows are rendered", async () => {
  const { container, getByTestId, getByRole } = mount(sideways);
  const rows = () => [...container.querySelectorAll<HTMLElement>("tr[data-row]")];
  await expect.poll(() => rows().length).toBeGreaterThan(9);
  expect(rows().length).toBeLessThan(100);
  scrollTo(0, 90_000);
  await expect.poll(() => rows().some((row) => row.dataset.row === "item-3000")).toBe(true);
  expect(rows().length).toBeLessThan(100);
  scrollTo(0, 0);
  // The heading over two pinned columns is pinned as they are.
  const heading = getByRole("columnheader", { name: "Item" });
  expect([heading.dataset.pinned, heading.style.getPropertyValue("--column-offset")]).toEqual([
    "start",
    "0px",
  ]);
  expect(heading.hasAttribute("data-edge")).toBe(true);
  expect(getByTestId("box").scrollHeight).toBeGreaterThan(300_000);
});

test("in a shadow root, the rows follow the box around them too", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = document.createElement("div");
  host.attachShadow({ mode: "open" }).append(root);
  const app = createApp({ root });
  const dispose = app.mount(scrolling(app)) as () => void;
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const scroller = await vi.waitUntil(() => root.querySelector("[data-testid=scroller]"));
  const row = (number: number) => root.querySelector(`[data-row="item-${number}"]`);
  await expect.poll(() => row(9)).not.toBeNull();
  scroller.scrollTop = 90_000;
  await expect.poll(() => row(3005)).not.toBeNull();
  scroller.scrollTop = 150_000;
  await expect.poll(() => row(5005)).not.toBeNull();
});

test("cells: a pinned row's cells are selected beside the others", async () => {
  const { container, user } = mount(pinned);
  const cell = (row: string) =>
    container.querySelector<HTMLElement>(`[data-row=${row}] > [data-column=name]`)!;
  await user.click(cell("a"));
  await user.click(cell("b"), { modifiers: ["Control"] });
  expect(document.activeElement).toBe(cell("b"));
  expect(cell("b").hasAttribute("data-active")).toBe(true);
  expect(cell("a").getAttribute("aria-selected")).toBe("true");
});
