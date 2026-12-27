// What the primitives in src/primitives/ need from the DOM: where a scroller stands, which row a key moves to, and
// keeping focus on the active row. The rows' order and labels come from data (./list-data.ts); a row in the document
// is found by `data-bisque-item` and its `data-key`.
import { createEffect, createMemo, createSignal, untrack, type Accessor } from "solid-js";
import {
  activeItem,
  createLabelSearch,
  keptRows,
  movedIndex,
  type ActiveItem,
  type ListItem,
  type Move,
} from "./list-data.ts";

export {
  enabledKeys,
  endRow,
  firstRow,
  keyTest,
  rangeBetween,
  renderedRows,
  withKeys,
  withoutKeys,
} from "./list-data.ts";

type MaybeElement = HTMLElement | undefined;

/** How far a scroller is scrolled and how tall its viewport is, kept up to date. Both 0 until it is mounted. */
export function createViewport(scroller: Accessor<MaybeElement>): [Accessor<number>, Accessor<number>] {
  const [top, setTop] = createSignal(0);
  const [height, setHeight] = createSignal(0);
  createEffect(
    () => scroller(),
    (el) => {
      if (!el) return;
      const read = () => {
        setTop(el.scrollTop);
        setHeight(el.clientHeight);
      };
      read();
      const observer = new ResizeObserver(read);
      observer.observe(el);
      el.addEventListener("scroll", read, { passive: true });
      return () => {
        observer.disconnect();
        el.removeEventListener("scroll", read);
      };
    },
  );
  return [top, height];
}

/** `rows`, in which a row that didn't change stays the same object: see `keptRows`. */
export function createKeptRows<T extends { key: string }>(rows: Accessor<T[]>): Accessor<T[]> {
  return createMemo((before: T[] | undefined) => keptRows(rows(), before));
}

/** Scrolls `scroller` just enough to show the row at `index` whole. */
export function scrollRowIntoView(scroller: MaybeElement, index: number, rowHeight: number): void {
  if (!scroller) return;
  const start = index * rowHeight;
  const end = start + rowHeight;
  if (start < scroller.scrollTop) scroller.scrollTop = start;
  else if (end > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = end - scroller.clientHeight;
}

/**
 * The active item, and how to ask for another: `first` at the start, then the one last asked for, for as long as it
 * is in the list and enabled, and then whichever takes over (`activeItem`). Asking for one that isn't there does
 * nothing.
 */
export function createActiveItem(
  items: Accessor<ListItem[]>,
  first: string | undefined,
  successors: Accessor<((key: string) => string[]) | undefined>,
): [Accessor<ActiveItem>, (key: string) => void] {
  // An object, so that asking for the same item twice is two requests.
  const [wanted, setWanted] = createSignal({ key: first });
  const state = createMemo((before: { active: ActiveItem; request: object } | undefined) => {
    const list = items();
    const request = wanted();
    const isNew = request !== before?.request;
    const isThere = isNew && list.some((item) => item.key === request.key && !item.disabled);
    const from = isThere ? { key: request.key, index: 0 } : before?.active;
    return { active: activeItem(list, from, successors()), request };
  });
  const active = createMemo(() => state().active, {
    equals: (a, b) => a.key === b.key && a.index === b.index,
  });
  return [active, (key) => void setWanted({ key })];
}

const MOVES: Record<string, Move> = {
  ArrowDown: "next",
  ArrowUp: "previous",
  Home: "first",
  End: "last",
  PageDown: "page-next",
  PageUp: "page-previous",
};

/** The key of the row an event came from. With `itself`, only when it came from the row and not something in it. */
export function rowKey(target: EventTarget | null, itself: boolean): string | undefined {
  if (!(target instanceof Element)) return undefined;
  const row = itself ? target : target.closest("[data-bisque-item]");
  return row?.getAttribute("data-key") ?? undefined;
}

/** How many rows PageUp and PageDown move by: those in view but one, so one of them stays in view. */
function rowsPerPage(list: MaybeElement, row: EventTarget | null): number {
  const height = row instanceof HTMLElement ? row.offsetHeight : 0;
  return list && height > 0 ? Math.max(1, Math.floor(list.clientHeight / height) - 1) : 1;
}

/**
 * Where a key pressed on a row moves focus to, as an index: an arrow key, Home, End, PageUp, PageDown, or typing the
 * start of a label. Undefined for a key that doesn't move it. A key that would scroll the list is kept from doing so.
 */
export function createListKeys(): (
  event: KeyboardEvent,
  items: ListItem[],
  index: number,
  loop: boolean,
  list: MaybeElement,
) => number | undefined {
  const [find] = createLabelSearch();
  return (event, items, index, loop, list) => {
    if (event.altKey || event.metaKey) return undefined;
    const move = MOVES[event.key];
    if (move) {
      if (event.ctrlKey && move !== "first" && move !== "last") return undefined;
      event.preventDefault();
      const to = movedIndex(items, index, move, loop, rowsPerPage(list, event.target));
      return to === -1 ? undefined : to;
    }
    if (event.ctrlKey || event.key.length !== 1 || event.key === " ") return undefined;
    const to = find(event.key, items.length, index, (at) =>
      items[at].disabled ? undefined : items[at].label,
    );
    return to === -1 ? undefined : to;
  };
}

/** The item of `all` for which `far` is least; the first of those that are as near. */
function nearest<T>(all: T[], far: (item: T) => number): T | undefined {
  let found: T | undefined;
  for (const item of all) if (found === undefined || far(item) < far(found)) found = item;
  return found;
}

/**
 * How focus moves among items that wrap into rows, for `move` of createListFocus: the arrow keys go to the nearest
 * item in their direction on the screen, Home and End to the ends of the row, and with Control to those of the list.
 * It reads where the items are, so the number of columns may change, and right to left needs nothing more.
 *
 * With -1 for `index`, while focus is in a control beside the items, ArrowDown in a text field moves to the first. Any
 * other control has its own use for the key, and so has an input method that is composing.
 *
 * Returns the index it moves to, `index` for a key it uses that leads nowhere, or undefined for any other key.
 */
export function gridMove(
  event: KeyboardEvent,
  items: ListItem[],
  index: number,
  list: MaybeElement,
): number | undefined {
  const { key } = event;
  if (index < 0) {
    const { target } = event;
    // Null for an input without a caret, such as a range.
    const inField = target instanceof HTMLInputElement && target.selectionStart !== null;
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing;
    const first = items.findIndex((item) => !item.disabled);
    if (key !== "ArrowDown" || !inField || modified || first === -1) return undefined;
    event.preventDefault();
    return first;
  }
  const isArrow = key.startsWith("Arrow");
  const isEnd = key === "Home" || key === "End";
  // PageUp and PageDown scroll the list, as they do without focus in it.
  if (key.startsWith("Page")) return index;
  if (event.altKey || event.metaKey || !(isEnd || (isArrow && !event.ctrlKey))) return undefined;
  event.preventDefault();

  const places = new Map(items.map((item, at) => [item.key, item.disabled ? -1 : at]));
  const cells = [...(list?.querySelectorAll("[data-bisque-item]") ?? [])].flatMap((element) => {
    const at = places.get(element.getAttribute("data-key") ?? "") ?? -1;
    return at === -1 ? [] : [{ at, box: element.getBoundingClientRect() }];
  });
  const here = cells.find((cell) => cell.at === index)?.box;
  if (!here) return index;
  type Cell = (typeof cells)[number];
  const inRowOf = (row: DOMRect) => (cell: Cell) =>
    cell.box.top < row.bottom - 1 && cell.box.bottom > row.top + 1;
  const across = ({ box }: Cell) => box.left + box.right - here.left - here.right;

  let to: number | undefined;
  if (isEnd) {
    const row = (event.ctrlKey ? cells : cells.filter(inRowOf(here))).map((cell) => cell.at);
    to = key === "Home" ? Math.min(...row) : Math.max(...row);
  } else if (key === "ArrowLeft" || key === "ArrowRight") {
    const side = key === "ArrowRight" ? 1 : -1;
    const beside = cells.filter((cell) => inRowOf(here)(cell) && across(cell) * side > 0);
    to = nearest(beside, (cell) => across(cell) * side)?.at;
  } else {
    const gap = ({ box }: Cell) => (key === "ArrowDown" ? box.top - here.bottom : here.top - box.bottom);
    const beyond = cells.filter((cell) => gap(cell) > -1);
    const next = nearest(beyond, gap);
    to = next && nearest(beyond.filter(inRowOf(next.box)), (cell) => Math.abs(across(cell)))?.at;
  }
  return to ?? index;
}

function rowOf(list: HTMLElement, key: string | undefined): HTMLElement | undefined {
  return [...list.querySelectorAll<HTMLElement>("[data-bisque-item]")].find(
    (row) => row.getAttribute("data-key") === key,
  );
}

const inRow = (target: Element | null) => (target?.closest("[data-bisque-item]") ? target : undefined);
const isLost = () => document.activeElement === null || document.activeElement === document.body;

/**
 * Keeps focus on the active row while focus is in `list`: it follows the active row, also when that changed because
 * the row that had focus was removed or disabled, or when the browser drops focus from a row that was only moved in
 * the document, as WebKit does. Focus that has left the list is let go.
 *
 * Returns what moves focus from a control beside the rows to a row, now or once it is active and rendered.
 */
export function createRowFocus(
  list: Accessor<MaybeElement>,
  active: Accessor<ActiveItem>,
): (key: string) => void {
  // The row, or the control in it, that has focus. Not a field beside the rows: typing in one that searches them
  // changes which is active.
  let had: Element | undefined;
  const focusActive = (el: HTMLElement) => {
    const row = rowOf(el, untrack(active).key);
    if (row && !row.contains(document.activeElement)) row.focus();
  };

  createEffect(
    () => list(),
    (el) => {
      if (!el) return;
      had = el.contains(document.activeElement) ? inRow(document.activeElement) : undefined;
      const onFocusIn = (event: FocusEvent) => {
        had = inRow(event.target as Element);
      };
      const onFocusOut = (event: FocusEvent) => {
        const next = event.relatedTarget as Node | null;
        if (next) {
          if (!el.contains(next)) had = undefined;
          return;
        }
        // A press on the page, or a row being removed: the event is the same. Once the change is over, and the
        // observer and the effect below have run, focus that is still nowhere has left. (Another window having it is neither.)
        setTimeout(() => {
          if (isLost() && document.hasFocus()) had = undefined;
        });
      };
      const observer = new MutationObserver((records) => {
        if (!had || !isLost()) return;
        const removed = records.flatMap((record) => [...record.removedNodes]);
        if (removed.some((node) => node.contains(had!))) focusActive(el);
      });
      observer.observe(el, { childList: true, subtree: true });
      el.addEventListener("focusin", onFocusIn);
      el.addEventListener("focusout", onFocusOut);
      return () => {
        observer.disconnect();
        el.removeEventListener("focusin", onFocusIn);
        el.removeEventListener("focusout", onFocusOut);
      };
    },
  );
  createEffect(
    () => active().key,
    () => {
      const el = untrack(list);
      if (el && had) focusActive(el);
    },
  );
  return (key) => {
    const el = untrack(list);
    if (!el) return;
    had = el;
    rowOf(el, key)?.focus();
  };
}
