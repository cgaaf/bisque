// Generated from src/primitives/selection.rx: change that.

// Selection over a list held as data: which keys are selected, and the ways to change that. For a widget that isn't
// in the catalogue. Where a Listbox fits, use it: it is this and more, with a form value.
//
// It works on the items, not on their elements, so it holds for rows that aren't rendered (./virtual-rows.rx) and for
// any element. A key that is selected stays selected when it leaves the list: a filter doesn't lose a selection.
import { action, createMemo, createSignal, onFlush, untrack, type Accessor } from "solid-js";
import { enabledKeys, rangeBetween, withKeys, withoutKeys } from "../../src/internal/impl/primitives.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { type ListItem, type PartProps } from "../types.tsx";

export type SelectionOptions = {
  // Whether more than one item can be selected. Default: false.
  multiple?: boolean;
  // The selected keys, when the caller holds them.
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
};

export type Selection = {
  value: string[];
  multiple: boolean;
  // Whether `key` is selected. Rows ask this, so that a change runs a few of them and not all.
  has: (key: string) => boolean;
  // Selects `key` alone.
  select: (key: string) => void;
  // Adds or removes `key`; with single selection, selects it.
  toggle: (key: string) => void;
  // Adds every enabled item from the last one selected or toggled to `key`.
  extendTo: (key: string) => void;
  // Selects every enabled item, or clears them when all are selected.
  toggleAll: () => void;
  clear: () => void;
  // A press on the row of `key`: selects it, toggles it with multiple selection, extends with Shift.
  press: (event: MouseEvent, key: string) => void;
  // The selection's keys, for a row's `onKeyDown`: Space, Enter, Shift+Space and Ctrl+A or Cmd+A.
  keyDown: (event: KeyboardEvent, key: string) => void;
  // For `onMove` of ./list-focus.rx: Shift with a key that moves focus selects on the way.
  follow: (event: KeyboardEvent, key: string, from: string | undefined) => void;
};

export function createSelection(
  items: Accessor<ListItem[]>,
  options: Accessor<SelectionOptions>,
): Accessor<Selection> {
  // The owner's handler is called in a change of its own (`onFlush`): one that saves holds its change until the
  // answer lands, and the selection would be held with it.
  const commit = action(function* (next: string[]): Generator<unknown, void, any> {
    setUncontrolled(next);
    if (options().onValueChange) {
      const report = options().onValueChange;
      onFlush(() => {
        report!(next);
      });
    }
  });
  const add = action(function* (keys: string[]): Generator<unknown, void, any> {
    if (!keys.every(isSelected)) {
      commit(withKeys(selected(), keys));
    }
  });
  const select = action(function* (key: string): Generator<unknown, void, any> {
    setAnchor(key);
    if (selected().length !== 1 || selected()[0] !== key) {
      commit([key]);
    }
  });
  const toggle = action(function* (key: string): Generator<unknown, void, any> {
    if (!isMultiple()) {
      select(key);
      return;
    }
    setAnchor(key);
    commit(isSelected(key) ? withoutKeys(selected(), [key]) : [...selected(), key]);
  });
  const extendTo = action(function* (key: string): Generator<unknown, void, any> {
    if (!isMultiple()) {
      select(key);
      return;
    }
    const from = anchor() ?? key;
    // Tested through a local: narrowing `anchor` itself would type the write as `undefined` (rx-tsc).
    const unset = anchor() === undefined;
    if (unset) {
      setAnchor(key);
    }
    add(rangeBetween(enabledKeys(items()), from, key));
  });
  const toggleAll = action(function* (): Generator<unknown, void, any> {
    if (!isMultiple()) {
      return;
    }
    const all = enabledKeys(items());
    if (all.every(isSelected)) {
      commit(withoutKeys(selected(), all));
    } else {
      add(all);
    }
  });
  const clear = action(function* (): Generator<unknown, void, any> {
    if (selected().length > 0) {
      commit([]);
    }
  });
  const press = action(function* (event: MouseEvent, key: string): Generator<unknown, void, any> {
    if (event.shiftKey) {
      extendTo(key);
    } else {
      toggle(key);
    }
  });
  const keyDown = action(function* (event: KeyboardEvent, key: string): Generator<unknown, void, any> {
    if (event.target !== event.currentTarget || event.altKey) {
      return;
    }
    const command = event.ctrlKey || event.metaKey;
    if (command && isMultiple() && (event.key === "a" || event.key === "A")) {
      event.preventDefault();
      toggleAll();
    } else {
      if (!command && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        if (event.shiftKey && event.key === " ") {
          extendTo(key);
        } else {
          toggle(key);
        }
      }
    }
  });
  const follow = action(function* (
    event: KeyboardEvent,
    key: string,
    from: string | undefined,
  ): Generator<unknown, void, any> {
    if (!isMultiple() || !event.shiftKey || event.key.length === 1) {
      return;
    }
    if (event.key.startsWith("Arrow")) {
      toggle(key);
    } else {
      add(rangeBetween(enabledKeys(items()), from ?? key, key));
    }
  });
  const initial = createMemo(() => untrack(() => [...(options().defaultValue ?? [])]));
  // Held as it is given, not seeded with a list: a list would be a store, which compares item by item.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  // Where a range starts.
  const [anchor, setAnchor] = createSignal<string | undefined>(undefined);
  const isMultiple = createMemo(() => options().multiple ?? false);
  const selected = createMemo(() => options().value ?? uncontrolled() ?? initial());
  const isSelected = createKeyTest(selected);
  const self = createFields(
    createMemo(() => ({
      value: selected(),
      multiple: isMultiple(),
      has: isSelected,
      select: select,
      toggle: toggle,
      extendTo: extendTo,
      toggleAll: toggleAll,
      clear: clear,
      press: press,
      keyDown: keyDown,
      follow: follow,
    })),
  );
  return self;
}

// What says a row's selection to assistive technology and to styles, spread on the row.
export function selectionItem(selection: Accessor<Selection>, item: Accessor<ListItem>): Accessor<PartProps> {
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    selection().press(event, item().key);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    selection().keyDown(event, item().key);
  });
  const isSelected = createMemo(() => selection().has(item().key));
  return createMemo<PartProps>(() => ({
    "aria-selected": isSelected() ? "true" : "false",
    "data-selected": isSelected() ? "" : undefined,
    onClick: item().disabled ? undefined : click,
    onKeyDown: item().disabled ? undefined : keyDown,
  }));
}
