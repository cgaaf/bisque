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
    if (event.defaultPrevented || event.altKey || event.metaKey) return undefined;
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

const isLost = () => document.activeElement === null || document.activeElement === document.body;

/**
 * Keeps focus on the active row while focus is in `list`: it follows the active row, also when that changed because
 * the row that had focus was removed or disabled. So it does when the browser drops
 * focus from a row that was only moved in the document, as WebKit does. Focus that has left the list is let go.
 */
export function createRowFocus(list: Accessor<MaybeElement>, active: Accessor<ActiveItem>): void {
  // The row, or the control in it, that has focus.
  let had: Element | undefined;
  const focusActive = (el: HTMLElement) => {
    const { key } = untrack(active);
    const rows = [...el.querySelectorAll<HTMLElement>("[data-bisque-item]")];
    const row = rows.find((candidate) => candidate.getAttribute("data-key") === key);
    if (row && !row.contains(document.activeElement)) row.focus();
  };

  createEffect(
    () => list(),
    (el) => {
      if (!el) return;
      had = el.contains(document.activeElement) ? document.activeElement! : undefined;
      const onFocusIn = (event: FocusEvent) => {
        had = event.target as Element;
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
}
