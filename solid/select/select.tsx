// Generated from src/select/select.rx: change that.

// A select on a custom listbox. A styleable native <select> (`appearance: base-select`) isn't shipped in Firefox
// yet, so the roles, selection, typeahead and keyboard navigation are the library's. The popup is a native
// `popover`: the trigger opens and closes it with `popovertarget`, and the browser provides the top layer,
// closing on Escape and on a press outside, and the placement against the trigger (CSS anchor positioning). There
// is no Portal, Positioner, Backdrop or Arrow part, and the items stay in the document while it is closed.
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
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
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createRovingFocus, focusElement, focusListItem, clickElement } from "../internal/dom.ts";
import {
  createTypeahead,
  elementText,
  itemValue,
  createOnShow,
  createLabels,
  createItemObserver,
  hasFocus,
} from "../../src/internal/impl/listbox.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { createPopoverState, popoverPopupProps, type PopoverState } from "../internal/popover.tsx";
import { arrowStyle } from "../../src/internal/impl/native.ts";
import { field, fieldControlProps } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type SpanProps,
  type PartProps,
  type PlacementProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// A value and the text that names it: what SelectValue shows for a value whose item isn't rendered.
export type SelectItemLabel = { value: string; label: string };

export type SelectOpenFocus = "container" | "first-item" | "last-item" | "current-item";

// `popupId` (from PopoverState) is the listbox's id.
export type SelectContext = PopoverState & {
  multiple: boolean;
  // The selected values: none or one, or any number when `multiple`.
  selected: string[];
  // Whether a value is selected. An option asks this rather than searching `selected`, so that a change runs
  // a few of them and not all.
  isSelected: (value: string) => boolean;
  // What names a value: its label in the `items` prop, else what its item registered.
  labelOf: (value: string) => string | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  // The app is fetching the options (the `loading` prop).
  loading: boolean;
  // Where focus goes when the popup opens (`current-item` is the selected item, else the first).
  openFocus: SelectOpenFocus;
  setOpenFocus: (focus: SelectOpenFocus) => void;
  openWith: (focus: SelectOpenFocus) => void;
  focusTrigger: () => void;
  // Selects `value` (single: and closes), or toggles it (multiple).
  choose: (value: string) => void;
  // Typeahead: on the closed trigger it selects the match, in the open popup it focuses it.
  typeClosed: (key: string) => void;
  typeOpen: (key: string) => void;
  resetTypeahead: () => void;
  // Focus for an enclosing Field: in while on the trigger or in the popup, out once it leaves both.
  fieldFocus: () => void;
  fieldBlur: (next: Node | null) => void;
  // An item names its value: the label is kept after the item is gone, for the selected value.
  registerLabel: (value: string, label: string) => void;
};

export const select = createContext<Accessor<SelectContext>>();

export type SelectRootProps = {
  // Single selection: the selected value, null for none.
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  // Any number of values may be selected; they are then `values`, `defaultValues` and `onValuesChange`.
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  // Called after the browser or a part opened or closed it. A press outside and Escape can't be refused: a
  // controlled select that keeps `open` true is shown again.
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  // The popup can be opened and browsed, but nothing can be selected.
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot) the select submits its value with a <form>; with `multiple`, one
  // entry per selected value.
  name?: string;
  // The label of each value, when it must be known before its item has rendered, or differs from the item's text.
  items?: SelectItemLabel[];
  // Whether the options are being fetched (`pending? fruits` for `fruits = await loadFruits()`): the popup is
  // `aria-busy`, the parts carry `data-loading`, and SelectValue shows nothing for a value it can't name yet.
  loading?: boolean;
  children?: JSX.Element;
};

export function SelectRoot(props: SelectRootProps) {
  function labelOf(value: string): string | undefined {
    return labels().get(value);
  }
  // The app's handlers are called in a change of their own (`onFlush`), never in the change that updates the select:
  // a handler that writes something a loading question reads would hold the select's own state with it.
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const notifyValue = action(function* (next: string | null): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const notifyValues = action(function* (next: string[]): Generator<unknown, void, any> {
    if (props.onValuesChange) {
      const report = props.onValuesChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const setOpenFocus = action(function* (focus: SelectOpenFocus): Generator<unknown, void, any> {
    writeOpenFocus(focus);
  });
  const openWith = action(function* (focus: SelectOpenFocus): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    writeOpenFocus(focus);
    state().setOpen(true);
  });
  const focusOpened = action(function* (): Generator<unknown, void, any> {
    if (openFocus() === "container") {
      focusElement(state().popup);
    } else {
      focusListItem(
        state().popup,
        openFocus() === "last-item" ? "last" : openFocus() === "current-item" ? "current" : "first",
      );
    }
  });
  const focusTrigger = action(function* (): Generator<unknown, void, any> {
    focusElement(state().trigger);
  });
  const choose = action(function* (value: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    if (isMultiple()) {
      const next = isSelected(value) ? selected().filter((other) => other !== value) : [...selected(), value];
      setMany(next);
      notifyValues(next);
      return;
    }
    if (currentSingle() !== value) {
      setSingle(value);
      notifyValue(value);
    }
    // Focus leaves the popup before it closes, so it lands on the trigger in every engine.
    focusElement(state().trigger);
    state().setOpen(false);
  });
  const typeClosed = action(function* (key: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly() || isMultiple()) {
      return;
    }
    const found = itemValue(match(state().popup, key, currentSingle() ?? undefined));
    if (found !== undefined) {
      choose(found);
    }
  });
  const typeOpen = action(function* (key: string): Generator<unknown, void, any> {
    focusElement(match(state().popup, key, undefined));
  });
  const resetTypeahead = action(function* (): Generator<unknown, void, any> {
    resetMatch();
  });
  const fieldFocus = action(function* (): Generator<unknown, void, any> {
    if (f()) {
      f()!.setFocused(true);
    }
  });
  const fieldBlur = action(function* (next: Node | null): Generator<unknown, void, any> {
    const inside =
      (state().popup !== undefined && state().popup!.contains(next)) ||
      (state().trigger !== undefined && state().trigger!.contains(next));
    if (f() && !inside) {
      f()!.setFocused(false);
    }
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    if (f()) {
      f()!.setInput(element);
    }
  });
  // Opened before its options arrived (they come from a server): focus waited on the popup itself, and moves to the
  // item it was meant for once they are there.
  const itemsArrived = action(function* (count: number): Generator<unknown, void, any> {
    if (state().open && count > 0 && openFocus() !== "container" && hasFocus(state().popup)) {
      focusOpened();
    }
  });
  const f = useContext(field);
  const [single, setSingle] = createSignal<string | null>(untrack(() => props.defaultValue ?? null));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const initialMany = createMemo(() => untrack(() => [...(props.defaultValues ?? [])]));
  const [many, setMany] = createSignal<string[] | undefined>(undefined);
  const [openFocus, writeOpenFocus] = createSignal<SelectOpenFocus>("container");
  const isMultiple = createMemo(() => props.multiple ?? false);
  const currentSingle = createMemo(() => (props.value !== undefined ? props.value : single()));
  const selected = createMemo(() =>
    isMultiple()
      ? (props.values ?? many() ?? initialMany())
      : currentSingle() === null
        ? []
        : [currentSingle()!],
  );
  const isSelected = createKeyTest(selected);
  const isDisabled = createMemo(() => (props.disabled ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => props.readOnly ?? false);
  const isRequired = createMemo(() => props.required ?? false);
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  // `items` and `loading` are often read from an answer that can fail: a failure there is the app's to show, in its
  // `errored` region around the items, not a reason for the root to fail.
  const safe: SelectRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["items", "loading"],
    [],
  );
  const givenLabels = createMemo(() => safe.items ?? []);
  const isLoading = createMemo(() => safe.loading ?? false);
  const [labels, registerLabel] = createLabels(givenLabels, () => undefined);
  const inputName = createMemo(() => latest(() => props.name) ?? f()?.name);
  const [match, resetMatch] = createTypeahead();
  // Focus moves in once the popup is shown: an item can't take focus while it is hidden.
  createOnShow(
    createMemo(() => state().popup),
    focusOpened,
  );
  createItemObserver(
    createMemo(() => state().popup),
    itemsArrived,
  );
  const shared = createFields(
    createMemo(() => ({
      ...state(),
      multiple: isMultiple(),
      selected: selected(),
      isSelected: isSelected,
      labelOf: labelOf,
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      loading: isLoading(),
      openFocus: openFocus(),
      setOpenFocus: setOpenFocus,
      openWith: openWith,
      focusTrigger: focusTrigger,
      choose: choose,
      typeClosed: typeClosed,
      typeOpen: typeOpen,
      resetTypeahead: resetTypeahead,
      fieldFocus: fieldFocus,
      fieldBlur: fieldBlur,
      registerLabel: registerLabel,
    })),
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
    <SelectProvider value={shared}>
      <>
        {props.children}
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
    </SelectProvider>
  );
}

// The state attributes the trigger, value and icon share.
function selectState(c: Accessor<SelectContext>): Accessor<PartProps> {
  // An equation, for the attribute to change with the answer and not with every selection.
  const empty = createMemo(() => c().selected.length === 0);
  return createMemo<PartProps>(() => ({
    "data-popup-open": c().open ? "" : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    "data-readonly": c().readOnly ? "" : undefined,
    "data-required": c().required ? "" : undefined,
    "data-loading": c().loading ? "" : undefined,
    "data-placeholder": empty() ? "" : undefined,
  }));
}

// Spread on a <button>: `popovertarget` makes the browser open and close the popup on a click, Enter and Space,
// and anchor the popup to it. The arrow keys open it through the select, and typing on the closed trigger selects.
export function selectTrigger(c: Accessor<SelectContext>): Accessor<PartProps> {
  // A click from the keyboard (Enter, Space) has no pointer detail: it opens on the selected item, else the
  // first. A pointer opens on the selected item, else on the list itself.
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    c().setOpenFocus(event.detail === 0 || c().selected.length > 0 ? "current-item" : "container");
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!c().open) {
        c().openWith("current-item");
      }
    } else {
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!c().open) {
          c().openWith(c().selected.length > 0 ? "current-item" : "last-item");
        }
      } else {
        if (!event.ctrlKey && !event.metaKey && !event.altKey && !c().open) {
          c().typeClosed(event.key);
        }
      }
    }
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    c().fieldFocus();
  });
  const blur = action(function* (
    event: FocusEvent & { relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    c().resetTypeahead();
    c().fieldBlur(event.relatedTarget);
  });
  const state = selectState(c);
  return createMemo<PartProps>(() => ({
    type: "button",
    popovertarget: c().popupId,
    "aria-expanded": c().open ? "true" : "false",
    "aria-controls": c().popupId,
    ref: c().setTrigger,
    role: "combobox",
    "aria-haspopup": "listbox",
    "aria-readonly": c().readOnly ? "true" : undefined,
    "aria-required": c().required ? "true" : undefined,
    disabled: c().disabled ? true : undefined,
    onClick: press,
    onKeyDown: keyDown,
    onFocus: focus,
    onBlur: blur,
    ...state(),
  }));
}

export function SelectTrigger(props: ButtonProps) {
  const c = useContext(select);
  const f = useContext(field);
  // The field's focus handlers are left out: the trigger reports focus through the select, which counts the
  // popup as inside.
  const fieldProps = fieldControlProps(f);
  const inField = createMemo(() => withoutHandlers(fieldProps(), true));
  const own = selectTrigger(c);
  const withField = createMemo(() => mergeProps(inField(), own()));
  const merged = createMemo(() => latest(() => mergeProps(withField(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export type SelectValueProps = {
  // Shown while nothing is selected (the value then carries `data-placeholder`).
  placeholder?: string;
} & SpanProps;

// The selected item's label (labels joined by ", " when `multiple`), or the placeholder. While the options are loading,
// nothing for a value that has no label yet, rather than the raw value.
export function SelectValue(props: SelectValueProps) {
  const c = useContext(select);
  const text = createMemo(() =>
    c().selected.length === 0
      ? (latest(() => props.placeholder) ?? "")
      : c()
          .selected.map((value) => c().labelOf(value) ?? (c().loading ? "" : value))
          .filter((name) => name !== "")
          .join(", "),
  );
  const state = selectState(c);
  const merged = createMemo(() => latest(() => mergePropsExcept(state(), props, ["placeholder"])));
  return <span {...merged()}>{text()}</span>;
}

// A decoration beside the value (a chevron), hidden from assistive technology.
export function SelectIcon(props: SpanProps) {
  const c = useContext(select);
  const state = selectState(c);
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true", ...state() }, props)));
  return <span {...merged()}>{props.children}</span>;
}

export type SelectPopupProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "start".
  align?: "start" | "center" | "end";
  // Gap between trigger and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

// The listbox, on a `popover="auto"` element placed against the trigger with CSS anchor positioning and at least
// as wide as it (`min-width: anchor-size(width)`). The browser closes it on Escape and on a press outside; style
// it with `:popover-open` and `@starting-style`.
export function selectPopup(
  c: Accessor<SelectContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.key === "Tab") {
      // Tab leaves the select, so it closes.
      c().setOpen(false);
    } else {
      if (event.key === "Escape") {
        // The browser closes it; focus goes back to the trigger first, which the browser alone does only when
        // the trigger had focus when it opened (Safari doesn't focus a clicked button).
        c().focusTrigger();
      } else {
        if (!event.ctrlKey && !event.metaKey && !event.altKey) {
          c().typeOpen(event.key);
        }
      }
    }
  });
  const focusOut = action(function* (
    event: FocusEvent & { relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    c().fieldBlur(event.relatedTarget);
  });
  createRovingFocus(
    createMemo(() => c().popup),
    createMemo(() => ({ orientation: "vertical", loop: false, tabStop: false })),
  );
  const base = popoverPopupProps(c, "auto", place, () => "bottom", "start");
  return createMemo<PartProps>(() => ({
    ...base(),
    style: { ...base().style, "min-width": "anchor-size(width)" },
    role: "listbox",
    tabindex: "-1",
    "aria-multiselectable": c().multiple ? "true" : undefined,
    "aria-readonly": c().readOnly ? "true" : undefined,
    "aria-busy": c().loading ? "true" : undefined,
    "data-loading": c().loading ? "" : undefined,
    onKeyDown: keyDown,
    onFocusOut: focusOut,
  }));
}

// The items stay in the document while it is closed: they name the selected value and answer typeahead on the
// closed trigger.
export function SelectPopup(props: SelectPopupProps) {
  const c = useContext(select);
  const own = selectPopup(c, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type SelectItemContext = {
  selected: boolean;
  disabled: boolean;
  highlighted: boolean;
  setText: (element: HTMLElement) => void;
};

export const selectItemState = createContext<Accessor<SelectItemContext>>();

export type SelectItemProps = {
  value: string;
  // The text that names the value, in SelectValue and for typeahead. Default: SelectItemText's text, else the
  // item's.
  label?: string;
  disabled?: boolean;
} & DivProps;

export function selectItem(
  c: Accessor<SelectContext>,
  value: Accessor<string>,
  label: Accessor<string | undefined>,
  disabled: Accessor<boolean>,
  highlighted: Accessor<boolean>,
  onHighlight: Accessor<(highlighted: boolean) => void>,
): Accessor<PartProps> {
  const focus = action(function* (): Generator<unknown, void, any> {
    onHighlight()(true);
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    onHighlight()(false);
  });
  const pointerMove = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!disabled()) {
      focusElement(event.currentTarget);
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      clickElement(event.currentTarget);
    }
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (!disabled()) {
      c().choose(value());
    }
  });
  const isSelected = createMemo(() => c().isSelected(value()));
  return createMemo<PartProps>(() => ({
    role: "option",
    tabindex: "-1",
    "aria-selected": isSelected() ? "true" : "false",
    "aria-disabled": disabled() ? "true" : undefined,
    "data-bisque-item": "",
    "data-bisque-current": isSelected() ? "" : undefined,
    "data-value": value(),
    "data-label": label(),
    "data-selected": isSelected() ? "" : undefined,
    "data-highlighted": highlighted() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    onFocus: focus,
    onBlur: blur,
    onPointerMove: pointerMove,
    onKeyDown: keyDown,
    onClick: click,
  }));
}

export function SelectItem(props: SelectItemProps) {
  const highlight = action(function* (next: boolean): Generator<unknown, void, any> {
    setHighlighted(next);
  });
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const setText = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setTextElement(el);
  });
  const c = useContext(select);
  const [highlighted, setHighlighted] = createSignal<boolean>(false);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [textElement, setTextElement] = createSignal<HTMLElement | undefined>(undefined);
  const isDisabled = createMemo(() => props.disabled ?? false);
  const isSelected = createMemo(() => c().isSelected(props.value));
  const own = selectItem(
    c,
    createMemo(() => latest(() => props.value)),
    createMemo(() => latest(() => props.label)),
    isDisabled,
    highlighted,
    () => highlight,
  );
  const withRef = createMemo(() => mergeProps(own(), { ref: setElement }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(withRef(), withoutHandlers(props, isDisabled()), ["value", "label", "disabled"]),
    ),
  );
  // Register the value's label once the item (and its text) are in the document. No cleanup: the label goes on
  // naming the value after the item is gone, and an item removed with its `for` row can't call an action from a
  // cleanup.
  watch(
    () => [element()] as const,
    ([$0]) => {
      if ($0) {
        c().registerLabel(props.value, props.label ?? elementText(textElement() ?? $0));
      }
    },
  );
  return (
    <SelectItemStateProvider
      value={createMemo(() => ({
        selected: isSelected(),
        disabled: isDisabled(),
        highlighted: highlighted(),
        setText: setText,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </SelectItemStateProvider>
  );
}

// The item's text: what SelectValue shows for it, when the item holds more than its label (an indicator).
export function SelectItemText(props: SpanProps) {
  const setText = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    item().setText(element);
  });
  const item = useContext(selectItemState);
  const merged = createMemo(() => latest(() => mergeProps({ ref: setText }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// Shown while its item is selected, unless `keepMounted`.
export function SelectItemIndicator(props: { keepMounted?: boolean } & SpanProps) {
  const item = useContext(selectItemState);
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

export type SelectGroupContext = {
  labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
};

export const selectGroup = createContext<Accessor<SelectGroupContext>>();

export function SelectGroup(props: DivProps) {
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "group", "aria-labelledby": labelId() }, props)),
  );
  return (
    <SelectGroupProvider value={createMemo(() => ({ labelId: labelId(), setLabelId: setLabelId }))}>
      <div {...merged()}>{props.children}</div>
    </SelectGroupProvider>
  );
}

export function SelectGroupLabel(props: DivProps) {
  const group = useContext(selectGroup);
  const id = createId("select-group-label");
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

export function SelectSeparator(props: DivProps) {
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "separator", "aria-orientation": "horizontal" }, props)),
  );
  return <div {...merged()}>{props.children}</div>;
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function selectArrow(c: Accessor<SelectContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-side": c().placement?.side,
    style: arrowStyle(c().placement),
  }));
}

export function SelectArrow(props: DivProps) {
  const c = useContext(select);
  const own = selectArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const SelectProvider = select;
const SelectItemStateProvider = selectItemState;
const SelectGroupProvider = selectGroup;
