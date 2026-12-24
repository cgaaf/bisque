import { expect, test } from "vitest";
import { flush, frame, mount } from "../test/browser.ts";
import list from "./fixtures/list.rx";
import order from "./fixtures/order.rx";

const rows = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
const focused = () => document.activeElement?.getAttribute("data-testid");
const inView = (row: HTMLElement, box: HTMLElement) => {
  const [a, b] = [row.getBoundingClientRect(), box.getBoundingClientRect()];
  return a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
};
/** Mounts the list, with focus on its Tab stop: the first row is disabled, so the second. */
async function open() {
  const app = mount(list);
  await frame();
  app.getByTestId("r1").focus();
  const text = (id: string) => app.getByTestId(id).textContent;
  return { ...app, box: app.getByTestId("list"), text };
}

test("renders the rows in view, and says where they are in the whole list", async () => {
  const { box, getByTestId } = await open();
  expect(rows().length).toBeLessThan(20);
  expect(box.scrollHeight).toBe(200000);
  expect(getByTestId("r3").getAttribute("aria-posinset")).toBe("4");
  expect(getByTestId("r3").getAttribute("aria-setsize")).toBe("10000");
  box.scrollTop = 100000;
  await expect.poll(() => rows().filter((row) => inView(row, box)).length).toBe(10);
  // The rows in view, four on either side, and the one with focus, which scrolling must not remove.
  expect(rows().length).toBeLessThan(20);
  expect(document.activeElement).toBe(getByTestId("r1"));
});

test("one Tab stop; keys reach rows that aren't rendered and skip disabled ones", async () => {
  const { box, user } = await open();
  expect(rows().filter((row) => row.tabIndex === 0)).toHaveLength(1);
  await user.keyboard("{End}");
  await expect.poll(focused).toBe("r9999");
  await expect.poll(() => inView(document.activeElement as HTMLElement, box)).toBe(true);
  expect(rows().filter((row) => row.tabIndex === 0)).toHaveLength(1);
  await user.keyboard("{Home}");
  await expect.poll(focused).toBe("r1");
  await user.keyboard("{PageDown}");
  // Nine rows on is r10, which is disabled.
  await expect.poll(focused).toBe("r9");
  await user.keyboard("{ArrowDown}");
  await expect.poll(focused).toBe("r11");
  // r10 and r100 match first, and are disabled.
  await user.keyboard("Row-10");
  await expect.poll(focused).toBe("r101");
  await user.keyboard("{Home}");
  await new Promise((resolve) => setTimeout(resolve, 600));
  await user.keyboard("Row-7777");
  await expect.poll(focused).toBe("r7777");
  await expect.poll(() => inView(document.activeElement as HTMLElement, box)).toBe(true);
});

test("keys held down don't get ahead of the rows", async () => {
  const { user } = await open();
  await user.keyboard("{ArrowDown>40/}");
  // Forty enabled rows on from r1, with r10, r20, r30 and r40 skipped.
  await expect.poll(focused).toBe("r45");
});

test("Space, Shift with the arrows, a Shift press and Ctrl+A select, rendered or not", async () => {
  const { box, user, text, getByTestId } = await open();
  await user.keyboard(" ");
  await expect.poll(() => text("value")).toBe("r1");
  await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
  await expect.poll(() => text("value")).toBe("r1 r2 r3");
  expect(getByTestId("r2").getAttribute("aria-selected")).toBe("true");
  expect(getByTestId("r4").getAttribute("aria-selected")).toBe("false");
  box.scrollTop = 1000 * 20;
  await expect.poll(() => document.querySelector("[data-testid=r1003]")).not.toBeNull();
  // From r3 to r1003 are 1001 rows, 100 of them disabled; r1 and r2 were selected already.
  await user.click(getByTestId("r1003"), { modifiers: ["Shift"] });
  await expect.poll(() => text("value")).toBe("903 selected");
  await user.keyboard("{Control>}a{/Control}");
  await expect.poll(() => text("value")).toBe("9000 selected");
  await user.keyboard("{Control>}a{/Control}");
  await expect.poll(() => text("value")).toBe("");
});

test("a disabled row can't be pressed", async () => {
  const { text, getByTestId } = await open();
  getByTestId("r0").click();
  await frame();
  expect(text("value")).toBe("");
});

test("when the row with focus goes, the nearest one takes focus", async () => {
  const { user, getByText } = await open();
  await user.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(focused).toBe("r3");
  getByText("Remove active").click();
  await expect.poll(focused).toBe("r4");
  expect(document.querySelector("[data-testid=r3]")).toBeNull();
  // It stays there when the other one comes back.
  getByText("Put back").click();
  await expect.poll(() => document.querySelector("[data-testid=r3]")).not.toBeNull();
  await frame();
  expect(focused()).toBe("r4");
});

test("a list that shrinks while scrolled to its end isn't left blank, and keeps focus", async () => {
  const { box, user, getByText } = await open();
  await user.keyboard("{End}");
  await expect.poll(focused).toBe("r9999");
  getByText("Shrink").click();
  await expect.poll(focused).toBe("r4");
  expect(rows().map((row) => row.getAttribute("data-testid"))).toEqual(["r0", "r1", "r2", "r3", "r4"]);
  expect(rows().every((row) => inView(row, box))).toBe(true);
});

test("when the row with focus is disabled, the nearest one takes focus", async () => {
  const { user, getByText } = await open();
  getByText("Disable active").click();
  await expect.poll(focused).toBe("r2");
  await user.keyboard("{ArrowUp}");
  await frame();
  expect(focused()).toBe("r2");
});

test("focus stays on its row when the list is put in another order", async () => {
  const { box, user, getByText } = await open();
  await user.keyboard("{ArrowDown}");
  await expect.poll(focused).toBe("r2");
  getByText("Reverse").click();
  await expect.poll(() => document.activeElement?.getAttribute("aria-posinset")).toBe("9998");
  expect(focused()).toBe("r2");
  await user.keyboard("{ArrowUp}");
  await expect.poll(focused).toBe("r3");
  await expect.poll(() => inView(document.activeElement as HTMLElement, box)).toBe(true);
});

test("focus stays on its row through any change of order, and goes to a neighbour when the row goes", async () => {
  const { getByTestId, getByLabelText } = mount(order);
  const input = getByLabelText("Order") as HTMLInputElement;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  getByTestId("a").focus();
  let keys = "abcdef".split("");
  for (let run = 0; run < 100; run += 1) {
    const had = focused()!;
    const before = keys;
    keys = "abcdefgh"
      .split("")
      .map((key) => [random(), key] as const)
      .toSorted(([a], [b]) => a - b)
      .slice(0, 1 + Math.floor(random() * 8))
      .map(([, key]) => key);
    input.value = keys.join("");
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    flush();
    // One change at a time, each seen by the list's observer.
    // oxlint-disable-next-line no-await-in-loop
    await Promise.resolve();
    const expected = keys.includes(had) ? had : keys[Math.min(before.indexOf(had), keys.length - 1)];
    expect(focused(), `${before.join("")} to ${keys.join("")} from ${had}`).toBe(expected);
  }
});

test("a press on the page takes focus out, and the list doesn't take it back", async () => {
  const { user, getByText, container } = await open();
  container.append(Object.assign(document.createElement("p"), { textContent: "Elsewhere" }));
  await user.click(getByText("Elsewhere"));
  expect(document.activeElement).toBe(document.body);
  getByText("Remove active").click();
  await frame();
  await frame();
  expect(document.activeElement).toBe(document.body);
});

test("focus isn't taken back once it has left the list", async () => {
  const { user, getByText } = await open();
  await user.keyboard("{ArrowDown}");
  await expect.poll(focused).toBe("r2");
  getByText("Before").focus();
  getByText("Remove active").click();
  await frame();
  await frame();
  expect(document.activeElement).toBe(getByText("Before"));
});

test("scrollTo shows a row without moving focus or the Tab stop", async () => {
  // Focus stays out of the list here: WebKit scrolls what has just taken focus into view a little later, over any
  // scroll made in between.
  const { getByTestId, getByText } = mount(list);
  await frame();
  getByText("Before").focus();
  getByText("Scroll").click();
  await expect.poll(() => getByTestId("list").scrollTop).toBe(5001 * 20 - 200);
  await expect.poll(() => document.querySelector("[data-testid=r5000]")).not.toBeNull();
  expect(document.activeElement).toBe(getByText("Before"));
  expect(getByTestId("r1").tabIndex).toBe(0);
});

test("scrolling keeps the rows that stay, elements and all", async () => {
  const { box, getByTestId } = await open();
  const row = getByTestId("r8");
  for (let step = 1; step <= 7; step += 1) {
    box.scrollTop = step * 20;
    // oxlint-disable-next-line no-await-in-loop
    await frame();
  }
  await expect.poll(() => document.querySelector("[data-testid=r20]")).not.toBeNull();
  expect(getByTestId("r8")).toBe(row);
});
