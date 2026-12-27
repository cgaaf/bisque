// Keyboard navigation inside a composite widget (menu, listbox, tabs, toolbar, toggle group).
//
// The DOM is the registry: a part marks itself an item with `data-bisque-item`, and a disabled one also carries
// `data-disabled`. Nothing registers with its parent, so items can be added, removed and reordered freely.
import { createEffect, untrack, type Accessor } from "solid-js";
import { createLabelSearch } from "./list-data.ts";

type MaybeElement = HTMLElement | undefined;

const LIST = "data-bisque-list";
const ITEM = "[data-bisque-item]";

export type RovingOptions = {
  orientation: "horizontal" | "vertical";
  /** Whether the arrow keys wrap around at the ends. */
  loop: boolean;
  /** Moves focus to an item by typing the start of its text: what `createTypeahead` returns. */
  typeahead?: (key: string, items: HTMLElement[], index: number) => number;
  /**
   * Whether the list is one Tab stop (tabs, toolbar, radio group): one item has `tabindex="0"`, the others
   * `-1`. That item is the one marked `data-bisque-current`, else the last one focused, else the first.
   * In a popup (menu, listbox) this is false and the part gives every item `tabindex="-1"`.
   */
  tabStop: boolean;
  /** Whether a key is left alone, for a list that can have text fields in it: `staysInField`. */
  skips?: (event: KeyboardEvent, step: number) => boolean;
};

/** Whether `item` is `container`'s own item, not one of a list nested inside it (a submenu, tabs in a panel). */
function belongsTo(item: HTMLElement, container: HTMLElement): boolean {
  // `container` may not carry the list marker yet: another part's effect can ask for its items first.
  const list = item.closest<HTMLElement>(`[${LIST}]`);
  return list === null || list === container || !container.contains(list);
}

/** A disabled item is skipped, unless it is marked `data-focusable` (a toolbar button that stays reachable). */
function isFocusable(item: HTMLElement): boolean {
  if ((item as HTMLButtonElement).disabled) return false;
  return !item.hasAttribute("data-disabled") || item.hasAttribute("data-focusable");
}

/** The focusable items of `container`, in document order, leaving out those of a list nested inside it. */
export function listItems(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(ITEM)].filter(
    (item) => isFocusable(item) && belongsTo(item, container),
  );
}

/** Moves focus to the first, last or current (`data-bisque-current`) item of a list. */
export function focusListItem(container: MaybeElement, which: "first" | "last" | "current"): void {
  if (!container) return;
  const items = listItems(container);
  const current = items.find((item) => item.hasAttribute("data-bisque-current"));
  const target =
    which === "last" ? items[items.length - 1] : which === "current" ? (current ?? items[0]) : items[0];
  (target ?? container).focus();
}

/**
 * For `skips`: whether a key belongs to the text field it was pressed in, which is any but an arrow key with no text
 * left to cross. The field's handler can't stop the list's: Solid delegates `onKeyDown` to the document, which runs
 * after it.
 */
export function staysInField({ target, shiftKey }: KeyboardEvent, step: number): boolean {
  const { selectionStart: start, selectionEnd: end, value } = target as HTMLInputElement;
  // Undefined for what isn't a field, null for one without a caret, such as a checkbox.
  if (typeof start !== "number") return false;
  return !step || shiftKey || start !== end || (step > 0 ? start < value.length : start > 0);
}

/** For `skips`: a toolbar moves by the arrow keys alone. */
export const skipsInToolbar = (event: KeyboardEvent, step: number): boolean =>
  !step || staysInField(event, step);

/** For `typeahead`: the place of the item whose text starts with what was typed, or -1. */
export function createTypeahead(): (key: string, items: HTMLElement[], index: number) => number {
  const [find] = createLabelSearch();
  return (key, items, index) => find(key, items.length, index, (at) => items[at].textContent?.trim());
}

export function createRovingFocus(container: Accessor<MaybeElement>, options: Accessor<RovingOptions>): void {
  // Options are read when used, never tracked: changing one must not tear the listeners down.
  const current = () => untrack(options);
  createEffect(
    () => container(),
    (el) => {
      if (!el) return;
      el.setAttribute(LIST, "");

      // Remembered while it is disabled, as a button is while it saves.
      let lastFocused: HTMLElement | undefined;
      const syncTabStop = (focused?: HTMLElement) => {
        lastFocused = focused ?? lastFocused;
        const items = listItems(el);
        const stop =
          focused ??
          items.find((item) => item.hasAttribute("data-bisque-current")) ??
          items.find((item) => item === lastFocused) ??
          items.find((item) => item.getAttribute("tabindex") === "0") ??
          items[0];
        for (const item of el.querySelectorAll<HTMLElement>(ITEM)) {
          if (belongsTo(item, el)) item.setAttribute("tabindex", item === stop ? "0" : "-1");
        }
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
        const target = event.target as HTMLElement;
        if (target !== el && !belongsTo(target, el)) return;
        const { orientation, loop, typeahead, skips } = current();
        const { key } = event;
        const [back, forth] =
          orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
        const step = key === forth ? 1 : key === back ? -1 : 0;
        const items = listItems(el);
        if (items.length === 0 || skips?.(event, step)) return;
        const index = items.indexOf(document.activeElement as HTMLElement);
        const last = items.length - 1;
        let next = -1;
        if (step > 0) next = index < last ? index + 1 : loop ? 0 : last;
        else if (step < 0) next = index > 0 ? index - 1 : loop || index < 0 ? last : 0;
        else if (key === "Home") next = 0;
        else if (key === "End") next = last;
        else if (typeahead && key.length === 1 && key !== " ") next = typeahead(key, items, index);
        if (next < 0) return;
        event.preventDefault();
        items[next].focus();
      };

      const onFocusIn = (event: FocusEvent) => {
        const target = event.target as HTMLElement;
        if (target.matches(ITEM) && belongsTo(target, el)) syncTabStop(target);
      };

      el.addEventListener("keydown", onKeyDown);
      const stop = () => el.removeEventListener("keydown", onKeyDown);
      if (!current().tabStop) return stop;
      el.addEventListener("focusin", onFocusIn);
      syncTabStop();
      const observer = new MutationObserver(() => syncTabStop());
      observer.observe(el, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-disabled", "data-focusable", "disabled", "data-bisque-current"],
      });
      return () => {
        stop();
        el.removeEventListener("focusin", onFocusIn);
        observer.disconnect();
      };
    },
  );
}
