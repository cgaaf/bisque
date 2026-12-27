// What a table needs from the page: which rows are in view, and dragging a column's edge.
import { createEffect, createSignal, onCleanup, untrack, type Accessor } from "solid-js";
import type { Column, Row, Table } from "./table.ts";

type MaybeElement = HTMLElement | undefined;

export type TableWindowOptions = {
  /** The height of a row, in pixels. A row that turns out to have another (it wraps, or shows its details) is
   * measured, and the scrollbar follows. */
  rowHeight: number;
  /** Rows rendered beyond each edge of the view. Default: 6. */
  overscan?: number;
};

export type TableWindow = {
  /** The rows to render: those in view and a few around them. */
  readonly rows: Row[];
  /** The height of the rows left out before and after them, in pixels. */
  readonly before: number;
  readonly after: number;
  /** For the `<tbody>`. */
  ref: (body: HTMLElement) => void;
  /** Scrolls just far enough to show a row whole. */
  scrollTo: (id: string) => void;
};

/** The heights of a list's rows added up, where most have the same height. */
export class Heights {
  readonly #rowHeight: number;
  /** The rows of another height, in order, each with how much all of them up to it add. */
  readonly #others: { at: number; extra: number; sum: number }[] = [];
  constructor(rowHeight: number, others: { at: number; height: number }[]) {
    this.#rowHeight = Math.max(1, rowHeight);
    let sum = 0;
    for (const { at, height } of others.toSorted((a, b) => a.at - b.at)) {
      const extra = height - this.#rowHeight;
      this.#others.push({ at, extra, sum: (sum += extra) });
    }
  }
  /** Where the row at `at` starts. */
  startOf(at: number): number {
    let [low, high] = [0, this.#others.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.#others[middle].at < at) low = middle + 1;
      else high = middle;
    }
    return at * this.#rowHeight + (this.#others[low - 1]?.sum ?? 0);
  }
  /** The row that `y` is in, of `count` rows; the last one when it is past them. */
  rowAt(y: number, count: number): number {
    let [low, high] = [0, Math.max(0, count - 1)];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.startOf(middle) <= y) low = middle;
      else high = middle - 1;
    }
    return low;
  }
}

/** The rows to render, from `start` up to `end`: those between `top` and `top + height`, and some beyond each edge. */
export function rangeIn(
  heights: Heights,
  count: number,
  view: { top: number; height: number },
  overscan: number,
) {
  if (count === 0) return { start: 0, end: 0 };
  // Held inside the rows there are: a table that has just got shorter hasn't scrolled back yet.
  const top = Math.min(view.top, heights.startOf(count) - view.height);
  const start = Math.max(0, heights.rowAt(top, count) - overscan);
  const end = Math.min(count, heights.rowAt(top + view.height, count) + 1 + overscan);
  return { start, end };
}

/** A row is a `<tr data-row>`, and the details under it a `<tr data-details>`, both with the row's id. */
const idOf = (row: Element) => row.getAttribute("data-row") ?? row.getAttribute("data-details");

/** What `element` is in, from the inside out, through the shadow roots of custom elements. */
function around(element: Element): Element[] {
  const above = element.parentElement ?? (element.getRootNode() as Partial<ShadowRoot>).host;
  return above ? [above, ...around(above)] : [];
}

/** The nearest element that scrolls `element` up and down; undefined when the page does. One that scrolls sideways
 * says `auto` for both, so what counts is whether it holds more than it shows. */
const scrollerOf = (element: Element): MaybeElement =>
  around(element).find(
    (above): above is HTMLElement =>
      above !== document.body &&
      above !== document.documentElement &&
      above.scrollHeight > above.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(above).overflowY),
  );

/** The rows of a table's page that are in view, inside whatever scrolls the table: an element, or the page. */
export function createTableWindow(
  table: Accessor<Table>,
  options: Accessor<TableWindowOptions>,
): TableWindow {
  const [body, setBody] = createSignal<MaybeElement>(undefined);
  // Where the scroller's top edge is in the rows: before them while a header, or the page above, is still in view.
  const [view, setView] = createSignal(
    { top: 0, height: 0 },
    { equals: (a, b) => a.top === b.top && a.height === b.height },
  );
  // Heights that differ from `rowHeight`, by row id, and whether the row was open then.
  const [measured, setMeasured] = createSignal<ReadonlyMap<string, { height: number; open: boolean }>>(
    new Map(),
  );
  // The row that has focus stays in the document wherever the table is scrolled to, or the keyboard would lose its place.
  const [focused, setFocused] = createSignal<string | undefined>(undefined);
  const { internals } = untrack(table);

  const total = internals.memo(() => internals.onPage().length);
  const heights = internals.memo(() => {
    const others = [...measured()].flatMap(([id, { height, open }]) => {
      const at = internals.isOpen(id) === open ? internals.placeOnPage(id) : -1;
      return at < 0 ? [] : { at, height };
    });
    return new Heights(options().rowHeight, others);
  });
  const range = internals.memo(
    () => rangeIn(heights(), total(), view(), options().overscan ?? 6),
    (a, b) => a.start === b.start && a.end === b.end,
  );
  // Out of view it doesn't matter where the focused row stands, so it goes next to the others.
  const kept = internals.memo(() => {
    const id = focused();
    const at = id === undefined ? -1 : internals.placeOnPage(id);
    const { start, end } = range();
    return at >= 0 && (at < start || at >= end) ? at : -1;
  });
  const heightAt = (at: number) => heights().startOf(at + 1) - heights().startOf(at);
  const rows = internals.rowObjects(() => {
    const { start, end } = range();
    const page = internals.onPage();
    if (kept() < 0) return page.subarray(start, end);
    const list = [...page.subarray(start, end)];
    return kept() < start ? [page[kept()], ...list] : [...list, page[kept()]];
  });

  onCleanup(internals.setWindow(rows));

  const focusIn = (event: FocusEvent) =>
    setFocused((event.target as Element).closest("[data-row]")?.getAttribute("data-row") ?? undefined);
  let read: (() => void) | undefined;
  const follow = (element: HTMLElement) => {
    const scrolled = () => {
      const scroller = scrollerOf(element);
      const { top } = element.getBoundingClientRect();
      const edge = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
      setView({ top: edge - top, height: scroller?.clientHeight ?? innerHeight });
    };
    read = scrolled;
    read();
    // Which element scrolls depends on how many rows there are, so every one around the table is listened to.
    const above = around(element);
    const resized = new ResizeObserver(scrolled);
    for (const each of [element, ...above]) resized.observe(each);
    for (const each of [document, ...above]) each.addEventListener("scroll", scrolled, { passive: true });

    const measure = new ResizeObserver((entries) => {
      const ids = new Set(entries.flatMap(({ target: row }) => (row.isConnected ? (idOf(row) ?? []) : [])));
      const sums = new Map<string, number>();
      for (const row of element.children) {
        const id = idOf(row);
        if (id !== null && ids.has(id))
          sums.set(id, (sums.get(id) ?? 0) + row.getBoundingClientRect().height);
      }
      setMeasured((now) => {
        const { rowHeight } = untrack(options);
        const next = new Map(now);
        for (const [id, height] of sums) {
          if (Math.abs(height - rowHeight) < 0.5) next.delete(id);
          else if (
            now.get(id)?.height !== height ||
            now.get(id)?.open !== untrack(() => internals.isOpen(id))
          )
            next.set(id, { height, open: untrack(() => internals.isOpen(id)) });
        }
        const same = next.size === now.size && [...next].every(([id, value]) => now.get(id) === value);
        return same ? now : next;
      });
    });
    const watch = () => {
      for (const row of element.children) if (idOf(row) !== null) measure.observe(row);
    };
    watch();
    const changed = new MutationObserver((records) => {
      for (const { removedNodes } of records)
        for (const node of removedNodes) if (node instanceof Element) measure.unobserve(node);
      watch();
    });
    changed.observe(element, { childList: true });

    const focusOut = (event: FocusEvent) => {
      if (!element.contains(event.relatedTarget as Node | null)) setFocused(undefined);
    };
    element.addEventListener("focusin", focusIn);
    element.addEventListener("focusout", focusOut);
    return () => {
      for (const each of [document, ...above]) each.removeEventListener("scroll", scrolled);
      element.removeEventListener("focusin", focusIn);
      element.removeEventListener("focusout", focusOut);
      for (const observer of [resized, measure, changed]) observer.disconnect();
    };
  };
  createEffect(body, (element) => (element ? follow(element) : undefined));

  return {
    get rows() {
      return rows();
    },
    get before() {
      const { start } = range();
      const at = kept();
      return Math.max(0, heights().startOf(start) - (at >= 0 && at < start ? heightAt(at) : 0));
    },
    get after() {
      const { end } = range();
      const at = kept();
      return Math.max(
        0,
        heights().startOf(total()) - heights().startOf(end) - (at >= end ? heightAt(at) : 0),
      );
    },
    ref: (element) => void setBody(element),
    scrollTo: (id) => {
      const element = untrack(body);
      const at = untrack(() => internals.placeOnPage(id));
      if (!element || at < 0) return;
      const scroller = scrollerOf(element) ?? document.documentElement;
      const { top, height } = untrack(view);
      // What the header covers when it sticks.
      const covered = element.closest("table")?.tHead?.offsetHeight ?? 0;
      const [start, end] = untrack(() => [heights().startOf(at), heights().startOf(at + 1)]);
      if (start < top + covered) scroller.scrollTop += start - top - covered;
      else if (end > top + height) scroller.scrollTop += end - top - height;
      // Now, not at the scroll event, so that the next flush renders the row.
      read?.();
      // Rows that hadn't been rendered may turn out to have another height than was reckoned with, the row itself or
      // those just above it.
      requestAnimationFrame(() => {
        const row = element.querySelector(`:scope > [data-row="${CSS.escape(id)}"]`)?.getBoundingClientRect();
        if (!row) return;
        const edge = scroller === document.documentElement ? 0 : scroller.getBoundingClientRect().top;
        const above = row.top - edge - scroller.clientTop - covered;
        const below = row.bottom - edge - scroller.clientTop - scroller.clientHeight;
        if (above < 0) scroller.scrollTop += above;
        else if (below > 0) scroller.scrollTop += Math.min(below, above);
      });
    },
  };
}

/** A column's width: what the table holds for it, or as its header is on the page. */
export function columnWidth(column: Column, from: Element): number {
  const header = `:scope > thead [data-column="${CSS.escape(column.id)}"]`;
  const measured = () => from.closest("table")?.querySelector(header)?.getBoundingClientRect().width;
  return untrack(() => column.width) ?? Math.round(measured() ?? column.minWidth);
}

/** Gives every visible column the width it has on the page, so that changing one moves no other. */
function fixWidths(table: Table, element: Element): void {
  const columns = untrack(() => table.columns);
  if (untrack(() => columns.every((column) => column.width !== undefined))) return;
  const measured = columns.map((column) => [column.id, columnWidth(column, element)]);
  table.set("widths", (widths) => ({ ...widths, ...Object.fromEntries(measured) }));
}

/** Resizes a column by its handle, from the press to the release. Escape puts the width back. */
export function dragColumn(column: Column, event: PointerEvent): void {
  const handle = event.currentTarget as HTMLElement;
  const element = handle.closest("table");
  if (!element || event.button !== 0 || !untrack(() => column.canResize)) return;
  event.preventDefault();
  handle.focus();
  const { table, id } = column;
  const from = columnWidth(column, element);
  // Not in a test's dispatched event, whose pointer doesn't exist.
  if (event.isTrusted) handle.setPointerCapture(event.pointerId);
  const sign = handle.matches(":dir(rtl)") ? -1 : 1;
  // A column pinned to the end has its handle on the side it grows towards.
  const direction = untrack(() => column.pinned) === "end" ? -sign : sign;
  let width: number | undefined;
  const move = (to: PointerEvent) => {
    if (width === undefined) fixWidths(table, element);
    width = column.clampWidth(from + (to.clientX - event.clientX) * direction);
    table.internals.setResizing({ id, width });
  };
  const done = new AbortController();
  const end = (keep: boolean) => {
    done.abort();
    if (keep && width !== undefined) column.setWidth(width);
    table.internals.setResizing(undefined);
  };
  const { signal } = done;
  handle.addEventListener("pointermove", move, { signal });
  handle.addEventListener("pointerup", () => end(true), { signal });
  handle.addEventListener("pointercancel", () => end(false), { signal });
  handle.addEventListener(
    "keydown",
    (key) => {
      if (key.key !== "Escape") return;
      key.stopPropagation();
      end(false);
    },
    { signal },
  );
}

/** The keyboard's way to resize, from the handle: the arrow keys by 10 pixels (with Shift, 50), Home and End to the
 * smallest and largest width, Enter to fit what the column holds. */
export function resizeKey(column: Column, event: KeyboardEvent): void {
  const handle = event.currentTarget as HTMLElement;
  const element = handle.closest("table");
  if (!element || !untrack(() => column.canResize)) return;
  const now = columnWidth(column, element);
  const step = (event.shiftKey ? 50 : 10) * (handle.matches(":dir(rtl)") ? -1 : 1);
  const to: Record<string, number> = {
    ArrowRight: now + step,
    ArrowLeft: now - step,
    Home: untrack(() => column.minWidth),
    End: untrack(() => column.maxWidth),
  };
  if (event.key === "Enter") fitColumn(column, element);
  else if (Number.isFinite(to[event.key])) {
    fixWidths(column.table, element);
    column.setWidth(to[event.key]);
  } else return;
  event.preventDefault();
}

/** Makes a column as wide as the widest of its cells in the document, which carry its id in `data-column`. */
export function fitColumn(column: Column, from: Element): void {
  const element = from.closest("table");
  if (!element || !untrack(() => column.canResize)) return;
  fixWidths(column.table, element);
  const id = `[data-column="${CSS.escape(column.id)}"]`;
  const cells = Array.from(element.querySelectorAll<HTMLElement>(`:is(th, td)${id}`));
  const styles = cells.map((cell) => cell.style.cssText);
  // Rows that get lower for that moment can cut short what is scrolled.
  const scrolled = around(from).map((above) => [above, above.scrollTop] as const);
  // Out of the table for a moment, where nothing holds a cell to the column's width or cuts its content off.
  for (const { style } of cells) Object.assign(style, { position: "absolute", width: "max-content" });
  const widest = Math.max(...cells.map((cell) => cell.getBoundingClientRect().width));
  cells.forEach((cell, at) => (cell.style.cssText = styles[at]));
  for (const [above, top] of scrolled) if (above.scrollTop !== top) above.scrollTop = top;
  column.setWidth(Math.ceil(widest));
}

export type CheckboxState = { checked: boolean; mixed: boolean };

/** A native checkbox that shows what the table says: `ref` is for the input. After a press, which the browser shows
 * on its own, `settle` puts the box back to that, in case the app refused the change. */
export function createCheckbox(state: Accessor<CheckboxState>): {
  ref: (box: HTMLInputElement) => void;
  settle: () => void;
} {
  const [box, setBox] = createSignal<HTMLInputElement | undefined>(undefined);
  const show = (element: HTMLInputElement, { checked, mixed }: CheckboxState) =>
    void Object.assign(element, { checked, indeterminate: mixed });
  createEffect(
    () => ({ element: box(), now: state() }),
    ({ element, now }) => {
      if (element) show(element, now);
    },
  );
  return {
    ref: (element) => void setBox(element),
    settle: () => {
      const element = untrack(box);
      setTimeout(() => element && show(element, untrack(state)));
    },
  };
}
