// Generated from src/primitives/list-focus.rx: change that.

// Keyboard focus in a list or a grid held as data: one Tab stop, the arrow keys, Home, End, PageUp, PageDown and
// typeahead. For a widget that isn't in the catalogue.
//
// Real focus moves from row to row. It works on the items, so a key reaches a row that isn't rendered yet
// (./virtual-rows.rx, given `keep: focus.index`), and disabled items are skipped. When the active item goes away,
// the one nearest to where it was takes over, and focus with it.
import { action, createMemo, createSignal, onFlush, untrack, type Accessor } from "solid-js";
import {
  createActiveItem,
  createListKeys,
  createRowFocus,
  rowKey,
} from "../../src/internal/impl/primitives.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { type ListItem, type PartProps } from "../types.tsx";

export type ListMove = (
  event: KeyboardEvent,
  items: ListItem[],
  index: number,
  list: HTMLElement | undefined,
) => number | undefined;

export type ListFocusOptions = {
  // The item that is the Tab stop at first, such as the selected one. Default: the first enabled item.
  defaultActive?: string;
  // Whether the arrow keys go round the ends. Default: false.
  loopFocus?: boolean;
  // How the arrow keys, Home and End move. Default: up and down the list. `gridMove` of ../functions.js moves among
  // items that wrap into rows, by where they are on the screen. One of your own returns the index to move to, or
  // undefined for a key that isn't its own. `index` is -1 while focus is in a control beside the rows, such as a
  // search field, from which `gridMove` takes ArrowDown to the first of them. It isn't called for a control inside a row.
  move?: ListMove;
  // Which items take over from the active one when it goes away, best first. Default: the nearest to where it was.
  successors?: (key: string) => string[];
  // Called when a key moved focus, with the item it moved to and the one it left. `selection.follow` fits here.
  onMove?: (event: KeyboardEvent, key: string, from: string | undefined) => void;
};

export type ListFocus = {
  // The item that is the list's Tab stop, and has focus while focus is in the list.
  active: string | undefined;
  // Whether `key` is that item. Rows ask this, so that a change runs a few of them and not all.
  isActive: (key: string) => boolean;
  // Its place in the list; -1 when no item is enabled.
  index: number;
  // Makes an item the active one. Focus goes to it when focus is in the list.
  setActive: (key: string) => void;
  // Spread on the element that holds the rows.
  list: PartProps;
};

export function createListFocus(
  items: Accessor<ListItem[]>,
  options: Accessor<ListFocusOptions>,
): Accessor<ListFocus> {
  const setActive = action(function* (key: string): Generator<unknown, void, any> {
    activate(key);
  });
  const focusIn = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    setElement(event.currentTarget);
    const key = rowKey(event.target, false);
    if (key !== undefined && key !== active().key) {
      activate(key);
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented) {
      return;
    }
    const from = rowKey(event.target, true);
    // A key pressed in a control inside a row (an input, a button) is that control's.
    if (from === undefined && rowKey(event.target, false) !== undefined) {
      return;
    }
    const at = from === undefined ? -1 : active().index;
    const own = options().move ? options().move!(event, items(), at, element()) : undefined;
    const index =
      own ??
      (from === undefined ? undefined : move(event, items(), at, options().loopFocus ?? false, element()));
    if (index === undefined || index === at) {
      return;
    }
    const key = items()[index].key;
    activate(key);
    if (from === undefined) {
      enter(key);
    }
    if (options().onMove) {
      const report = options().onMove;
      onFlush(() => {
        report!(event, key, from);
      });
    }
  });
  const [element, setElement] = createSignal<HTMLElement | undefined>(undefined);
  const [active, activate] = createActiveItem(
    items,
    untrack(() => options().defaultActive),
    createMemo(() => options().successors),
  );
  const move = createListKeys();
  const enter = createRowFocus(element, active);
  // Named, so that it stays the same object while focus moves.
  const list = createMemo(() => ({ onFocusIn: focusIn, onKeyDown: keyDown }));
  const activeKey = createMemo(() => active().key);
  const isActive = createKeyTest(createMemo(() => (activeKey() === undefined ? [] : [activeKey()!])));
  const self = createFields(
    createMemo(() => ({
      active: active().key,
      isActive: isActive,
      index: active().index,
      setActive: setActive,
      list: list(),
    })),
  );
  return self;
}

// Spread on a row: its Tab stop, and what the list finds it by.
export function listFocusItem(focus: Accessor<ListFocus>, item: Accessor<ListItem>): Accessor<PartProps> {
  const isActive = createMemo(() => focus().isActive(item().key));
  return createMemo<PartProps>(() => ({
    "data-bisque-item": "",
    "data-key": item().key,
    tabindex: item().disabled ? undefined : isActive() ? "0" : "-1",
    "aria-disabled": item().disabled ? "true" : undefined,
    "data-disabled": item().disabled ? "" : undefined,
  }));
}
