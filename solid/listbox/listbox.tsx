// Generated from src/listbox/listbox.rx: change that.

// An always-visible list of options, with single or multiple selection: the WAI-ARIA Authoring Practices "Listbox"
// pattern (https://www.w3.org/WAI/ARIA/apg/patterns/listbox/). Base UI has no listbox; React Aria (ListBox), Ark UI,
// Kobalte, Bits UI and Headless UI do, and the parts here are named after Select's, whose popup is the same list.
//
// The native listbox is `<select multiple>` or `<select size>`. It isn't the base (native-select.browser.test.ts
// shows why): the form whose options can be styled, `appearance: base-select`, isn't shipped in Firefox (`pnpm
// baseline customizable-select`); without it WebKit lays the options out itself, ignoring their padding, and a
// click in a multiple list replaces the selection instead of toggling it. It has no horizontal orientation either.
// `focusgroup` would do the arrow keys, but is Chrome only. So the roles, the selection and the keyboard are the
// library's, and the value is submitted with a form through hidden inputs.
//
// Focus model: roving tabindex, as in Select. Each option takes real focus, so `:focus-visible` styles the focused
// option natively, the browser scrolls it into view, and a screen reader follows focus with nothing to keep in
// sync. `aria-activedescendant` is for a list whose focus must stay elsewhere (Combobox's input); nothing here
// needs that. One option is the Tab stop (`createRovingFocus`): while focus is inside, the option last focused; once
// it leaves, the first selected option (`createSelectedTabStop`), else the option last focused, else the first.
//
// Keyboard (APG): the arrow keys along `orientation` (Up/Down, or Left/Right), Home and End move focus, skipping
// disabled options, and typing moves to the next option whose label starts with what was typed. Space and Enter
// select the focused option. With `selectionFollowsFocus` (single selection only), moving focus selects. With
// `multiple`, selection is independent of focus: Space, Enter and a click toggle an option; Shift+Arrow moves focus
// and toggles the option it reaches; Shift+Space and Shift+click select every option from the anchor (the option
// last toggled) to this one; Ctrl/Cmd+Shift+Home and End select from the focused option to the first or last and
// move there; Ctrl/Cmd+A selects every enabled option, or clears them when all are already selected.
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  withoutHandlers,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createRovingFocus, focusElement, focusListItem } from "../internal/dom.ts";
import { createTypeahead, itemValue } from "../../src/internal/impl/listbox.ts";
import { withKeys, withoutKeys } from "../../src/internal/impl/primitives.ts";
import {
  selectionValues,
  enabledValues,
  valuesBetween,
  focusedValue,
  createSelectedTabStop,
} from "../../src/internal/impl/listbox-selection.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { createFormReset, sameValue, setInputValue } from "../../src/internal/impl/field.ts";
import { field, fieldGroupProps } from "../field/context.tsx";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";

export type ListboxOrientation = "vertical" | "horizontal";

export type ListboxContext = {
  multiple: boolean;
  // The selected values: none or one, or any number when `multiple`.
  selected: string[];
  // Whether a value is selected. An option asks this rather than searching `selected`, so that a change runs
  // a few of them and not all.
  isSelected: (value: string) => boolean;
  disabled: boolean;
  orientation: ListboxOrientation;
  // A press on an option: selects it (single), toggles it (multiple), or with `extend` selects every option from
  // the anchor to it (multiple).
  press: (value: string, extend: boolean) => void;
};

export const listbox = createContext<Accessor<ListboxContext>>();

export type ListboxRootProps = {
  // The selected value: a string, or null for none; with `multiple`, a list of strings.
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  // Called with the new value: a string (single selection) or a list of strings (`multiple`).
  onValueChange?: (value: any) => void;
  // Any number of options may be selected.
  multiple?: boolean;
  disabled?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot) the listbox submits its value with a <form>; with `multiple`, one
  // entry per selected value.
  name?: string;
  // Which arrow keys move focus: Up and Down, or Left and Right. Default: "vertical".
  orientation?: ListboxOrientation;
  // Whether the arrow keys wrap around at the ends. Default: false.
  loopFocus?: boolean;
  // Single selection only: moving focus with the keyboard selects the option it reaches. Default: false.
  selectionFollowsFocus?: boolean;
} & Omit<DivProps, "defaultValue">;

// The list itself, `role="listbox"`. Label it with `aria-label` or `aria-labelledby`, or put it in a FieldRoot,
// whose FieldLabel then labels it.
export function ListboxRoot(props: ListboxRootProps) {
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates the listbox: a
  // handler that saves holds its change until the answer lands, and the options would be held with it.
  const notify = action(function* (next: string[]): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      const reported = isMultiple() ? next : next.length > 0 ? next[0] : null;
      onFlush(() => {
        report(reported);
      });
    }
  });
  const commit = action(function* (next: string[]): Generator<unknown, void, any> {
    setUncontrolled(next);
    notify(next);
  });
  const choose = action(function* (value: string): Generator<unknown, void, any> {
    setAnchor(value);
    if (selected().length !== 1 || selected()[0] !== value) {
      commit([value]);
    }
  });
  const toggle = action(function* (value: string): Generator<unknown, void, any> {
    setAnchor(value);
    commit(isSelected(value) ? selected().filter((other) => other !== value) : [...selected(), value]);
  });
  const add = action(function* (values: string[]): Generator<unknown, void, any> {
    if (!values.every(isSelected)) {
      commit(withKeys(selected(), values));
    }
  });
  const extendTo = action(function* (value: string): Generator<unknown, void, any> {
    const from = anchor() ?? value;
    // Tested through a local: narrowing `anchor` itself would type the write as `undefined` (rx-tsc).
    const unset = anchor() === undefined;
    if (unset) {
      setAnchor(value);
    }
    add(valuesBetween(element(), from, value));
  });
  const press = action(function* (value: string, extend: boolean): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    if (!isMultiple()) {
      choose(value);
    } else {
      if (extend) {
        extendTo(value);
      } else {
        toggle(value);
      }
    }
  });
  const selectAll = action(function* (): Generator<unknown, void, any> {
    const all = enabledValues(element());
    if (all.every(isSelected)) {
      commit(withoutKeys(selected(), all));
    } else {
      add(all);
    }
  });
  // createRovingFocus listens on the list itself, so it has already moved focus for an arrow key, Home or End when
  // this (delegated to the document) runs: the option that had focus is the event's target, the one that has it now
  // is focusedValue.
  const keyDown = action(function* (
    event: KeyboardEvent & { target: EventTarget | null },
  ): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    const key = event.key;
    const command = event.ctrlKey || event.metaKey;
    const was = itemValue(event.target);
    const now = focusedValue(element());
    const moved = now !== undefined && now !== was;
    if (moved && !command && !event.altKey) {
      if (isMultiple() && event.shiftKey && key.startsWith("Arrow")) {
        toggle(now ?? "");
      } else {
        if (!isMultiple() && followsFocus()) {
          choose(now ?? "");
        }
      }
    } else {
      if (isMultiple() && command && event.shiftKey && (key === "Home" || key === "End")) {
        event.preventDefault();
        const all = enabledValues(element());
        if (all.length === 0) {
          return;
        }
        const end = key === "Home" ? all[0] : all[all.length - 1];
        add(valuesBetween(element(), now ?? end, end));
        focusListItem(element(), key === "Home" ? "first" : "last");
      } else {
        if (isMultiple() && command && !event.altKey && (key === "a" || key === "A")) {
          event.preventDefault();
          selectAll();
        } else {
          if ((key === " " || key === "Enter") && !command && !event.altKey) {
            if (now === undefined) {
              return;
            }
            event.preventDefault();
            if (isMultiple() && event.shiftKey && key === " ") {
              extendTo(now);
            } else {
              if (isMultiple()) {
                toggle(now);
              } else {
                choose(now);
              }
            }
          } else {
            if (!command && !event.altKey && key.length === 1) {
              const found = match(element(), key, undefined);
              if (found !== undefined) {
                focusElement(found);
                const value = itemValue(found);
                if (!isMultiple() && followsFocus() && value !== undefined) {
                  choose(value);
                }
              }
            }
          }
        }
      }
    }
  });
  const focusOut = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement; relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      resetMatch();
    }
  });
  // The browser has put the form's inputs back. Uncontrolled, the default is the new value, reported once if it
  // changed; controlled, the owner's value stays. The first hidden input isn't `type="hidden"` (Field validates it),
  // so the browser emptied it: its value is written back, since Solid writes it only when the value changes.
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = givenValue() !== undefined ? selectionValues(givenValue()) : [...initialValue()];
    setInputValue(input(), next.join(","));
    setAnchor(undefined);
    if (givenValue() === undefined && !sameValue(next, selected())) {
      setUncontrolled(next);
      notify(next);
    }
    if (f()) {
      f()!.reset(isMultiple() ? next : next.length > 0 ? next[0] : null);
    }
  });
  const writeElement = action(function* (div: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(div);
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const f = useContext(field);
  const initial = createMemo(() => untrack(() => selectionValues(props.defaultValue)));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  // Where a range starts: the option last selected or toggled on its own.
  const [anchor, setAnchor] = createSignal<string | undefined>(undefined);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [input, writeInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const isMultiple = createMemo(() => props.multiple ?? false);
  // `value` is often read from an answer that can fail (`value={saved}` with `saved = await load()`): a failure
  // there is the app's to show, in its `errored` region, not the listbox's. `null` is a controlled "nothing".
  const safe: ListboxRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    ["disabled"],
  );
  const givenValue = createMemo(() => safe.value);
  const selected = createMemo(() =>
    givenValue() !== undefined ? selectionValues(givenValue()) : (uncontrolled() ?? initial()),
  );
  const isSelected = createKeyTest(selected);
  // Read through `latest`, so the list's own state doesn't wait on an app's change that one of them comes from
  // (listbox.held.browser.test.ts). `disabled` is also often computed from a request that can fail.
  const isDisabled = createMemo(() => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false));
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const axis = createMemo(() => latest(() => props.orientation) ?? "vertical");
  const shouldLoop = createMemo(() => latest(() => props.loopFocus) ?? false);
  const followsFocus = createMemo(() => latest(() => props.selectionFollowsFocus) ?? false);
  const inputName = createMemo(() => latest(() => props.name) ?? f()?.name);
  // What a form reset puts back.
  const initialValue = createMemo(() => untrack(() => [...selected()]));
  const [match, resetMatch] = createTypeahead();
  createRovingFocus(
    element,
    createMemo(() => ({ orientation: axis(), loop: shouldLoop(), tabStop: true })),
  );
  // Tab comes back to the selected option, not the one focus left from.
  createSelectedTabStop(element);
  createFormReset(element, reset);
  const setElement = createRef(writeElement);
  const shared = createFields(
    createMemo(() => ({
      multiple: isMultiple(),
      selected: selected(),
      isSelected: isSelected,
      disabled: isDisabled(),
      orientation: axis(),
      press: press,
    })),
  );
  const value = createMemo(() => safe.value);
  const inField = fieldGroupProps(f);
  const own = createMemo(() =>
    mergeProps(inField(), {
      role: "listbox",
      "aria-multiselectable": isMultiple() ? "true" : undefined,
      "aria-orientation": axis(),
      "aria-disabled": isDisabled() ? "true" : undefined,
      "aria-required": isRequired() ? "true" : undefined,
      "data-orientation": axis(),
      "data-multiple": isMultiple() ? "" : undefined,
      "data-disabled": isDisabled() ? "" : undefined,
      ref: setElement,
      onKeyDown: keyDown,
      onFocusOut: focusOut,
    }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "multiple",
        "disabled",
        "required",
        "name",
        "orientation",
        "loopFocus",
        "selectionFollowsFocus",
      ]),
    ),
  );
  watch(
    () => [selected()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue(isMultiple() ? $0 : $0.length > 0 ? $0[0] : null);
      }
    },
  );
  return (
    <ListboxProvider value={shared}>
      <>
        <div {...merged()}>{safe.children}</div>
        <Show when={inputName() !== undefined || f() !== undefined}>
          <input
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={isMultiple() ? undefined : inputName()}
            value={selected().join(",")}
            required={isRequired()}
            disabled={isDisabled()}
            ref={setInput}
          />
        </Show>
        <Show when={isMultiple() && inputName() !== undefined}>
          <For each={selected()}>
            {(entry) => <input type="hidden" name={inputName()} value={entry} disabled={isDisabled()} />}
          </For>
        </Show>
      </>
    </ListboxProvider>
  );
}

export type ListboxItemContext = {
  selected: boolean;
  disabled: boolean;
};

export const listboxItemState = createContext<Accessor<ListboxItemContext>>();

export type ListboxItemProps = {
  value: string;
  // The text typeahead matches. Default: the option's text, leaving out what is `aria-hidden` (an indicator).
  label?: string;
  // Can't be selected, and the arrow keys and typeahead skip it.
  disabled?: boolean;
} & DivProps;

// An option. Its `tabindex` is written by the list (one option is the Tab stop), so a custom option built on this
// must carry `data-bisque-item` inside a ListboxRoot, as this does, and not set its own.
export function listboxItem(
  c: Accessor<ListboxContext>,
  value: Accessor<string>,
  label: Accessor<string | undefined>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  // A disabled option doesn't take focus from a press, and Shift+click doesn't select the page's text.
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (disabled() || (multiple() && event.shiftKey)) {
      event.preventDefault();
    }
  });
  const click = action(function* (
    event: MouseEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (disabled()) {
      return;
    }
    focusElement(event.currentTarget);
    c().press(value(), event.shiftKey);
  });
  const isSelected = createMemo(() => c().isSelected(value()));
  const multiple = createMemo(() => c().multiple);
  return createMemo<PartProps>(() => ({
    role: "option",
    "aria-selected": isSelected() ? "true" : "false",
    "aria-disabled": disabled() ? "true" : undefined,
    "data-bisque-item": "",
    "data-bisque-current": isSelected() ? "" : undefined,
    "data-value": value(),
    "data-label": label(),
    "data-selected": isSelected() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    onMouseDown: mouseDown,
    onClick: click,
  }));
}

// Style the focused option with `:focus-visible`: options take real focus.
export function ListboxItem(props: ListboxItemProps) {
  const c = useContext(listbox);
  const isDisabled = createMemo(() => (latest(() => props.disabled) ?? false) || c().disabled);
  const isSelected = createMemo(() => c().isSelected(props.value));
  const own = listboxItem(
    c,
    createMemo(() => latest(() => props.value)),
    createMemo(() => latest(() => props.label)),
    isDisabled,
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), withoutHandlers(props, isDisabled()), ["value", "label", "disabled"]),
    ),
  );
  return (
    <ListboxItemStateProvider value={createMemo(() => ({ selected: isSelected(), disabled: isDisabled() }))}>
      <div {...merged()}>{props.children}</div>
    </ListboxItemStateProvider>
  );
}

// The option's text, beside an indicator or other content.
export function ListboxItemText(props: SpanProps) {
  const rest = omit(props, "children");
  return <span {...rest}>{props.children}</span>;
}

// Shown while its option is selected, unless `keepMounted`; hidden from assistive technology, which hears
// `aria-selected`.
export function ListboxItemIndicator(props: { keepMounted?: boolean } & SpanProps) {
  const item = useContext(listboxItemState);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ "aria-hidden": "true", "data-selected": item().selected ? "" : undefined }, props, [
        "keepMounted",
      ]),
    ),
  );
  return (
    <Show when={item().selected || (props.keepMounted === undefined ? false : props.keepMounted)}>
      <span {...merged()}>{props.children}</span>
    </Show>
  );
}

export type ListboxGroupContext = {
  labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
};

export const listboxGroup = createContext<Accessor<ListboxGroupContext>>();

// A set of options, labelled by its ListboxGroupLabel.
export function ListboxGroup(props: DivProps) {
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "group", "aria-labelledby": labelId() }, props)),
  );
  return (
    <ListboxGroupProvider value={createMemo(() => ({ labelId: labelId(), setLabelId: setLabelId }))}>
      <div {...merged()}>{props.children}</div>
    </ListboxGroupProvider>
  );
}

export function ListboxGroupLabel(props: DivProps) {
  const group = useContext(listboxGroup);
  const id = createId("listbox-group-label");
  const merged = createMemo(() => latest(() => mergeProps({ id: id }, props)));
  // No cleanup: a label removed with a `for` row can't call an action from a cleanup, and its group goes with it.
  watch(
    () => [],
    () => {
      return group().setLabelId(id);
    },
  );
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const ListboxProvider = listbox;
const ListboxItemStateProvider = listboxItemState;
const ListboxGroupProvider = listboxGroup;
