// Generated from src/combobox/combobox.rx: change that.

// An input that filters a list of options. Focus stays in the input: the highlighted option is named by
// `aria-activedescendant`, not focused. Autocomplete (../autocomplete) is the same interaction where the input's
// text is the value: both are built on InputListRoot below, and its parts read the `combobox` context.
//
// The popup is a native `popover`, placed against the input (or ComboboxChips) with CSS anchor positioning and at
// least as wide as it. It is `popover="manual"`: the browser's light dismiss counts a press on the input that
// opened it as a press outside (in Chrome, Firefox and Safari alike: the `source` of `showPopover()` is not
// exempt), so this family closes it itself, on Escape, on Tab and on a press outside. There is no Portal or
// Positioner part. The options are rendered once the input has been focused, or from the start while a selected value has
// no label but theirs, and stay in the document while it is closed.
import {
  For,
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  onFlush,
  onSettled,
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
import { capturePointer } from "../../src/internal/impl/scroll-area.ts";
import { focusElement } from "../internal/dom.ts";
import {
  adjacentItemId,
  scrollItemIntoView,
  itemLabel,
  clickItem,
  itemIdByValue,
  itemValueById,
  elementText,
  matchesFilter,
  createOnShow,
  createOutsidePress,
  createLabels,
  createItemObserver,
  createInputValue,
} from "../../src/internal/impl/listbox.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { createPopoverState, popoverPopupProps, type PopoverState } from "../internal/popover.tsx";
import { arrowStyle, createOnce } from "../../src/internal/impl/native.ts";
import { field, fieldControlProps } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type SpanProps,
  type InputProps,
  type PartProps,
  type PlacementProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// A value and the text that names it: what the input and ComboboxValue show for a selected value.
export type ComboboxItemLabel = { value: string; label: string };

// How an autocomplete completes what is typed: "list" filters the options; "inline" shows the highlighted
// option's label in the input; "both" does both; "none" neither. A combobox is always "list".
export type AutocompleteMode = "list" | "both" | "inline" | "none";

// From PopoverState: `trigger` is what the popup is anchored to (ComboboxChips when there is one, else the
// input), `popup` the ComboboxPopup element.
export type ComboboxContext = PopoverState & {
  kind: "combobox" | "autocomplete";
  mode: AutocompleteMode;
  listId: string;
  multiple: boolean;
  // The selected values (none for an autocomplete).
  selected: string[];
  // Whether a value is selected. An option asks this rather than searching `selected`, so that a change runs
  // a few of them and not all.
  isSelected: (value: string) => boolean;
  // What names a value: its label in the `items` prop, else the one its option last showed.
  labelOf: (value: string) => string | undefined;
  // What the input shows.
  inputValue: string;
  // What the options are filtered by: "" (everything) while the input shows the selection.
  query: string;
  filtering: boolean;
  filter: ((label: string, query: string) => boolean) | undefined;
  // The id of the highlighted option, the input's `aria-activedescendant`.
  activeId: string | undefined;
  // Whether `id` is that option, asked as `isSelected` is.
  isHighlighted: (id: string) => boolean;
  // How many options are rendered (pass the filter).
  visibleCount: number;
  // The app is fetching the options (the `loading` prop).
  loading: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  openOnInputClick: boolean;
  input: HTMLElement | undefined;
  list: HTMLElement | undefined;
  setInput: (element: HTMLElement) => void;
  setList: (element: HTMLElement) => void;
  setChips: (element: HTMLElement) => void;
  setButton: (element: HTMLElement) => void;
  setClear: (element: HTMLElement) => void;
  // The input has been focused.
  focus: () => void;
  // The user typed `text`.
  changeInput: (text: string) => void;
  // Opens with an option highlighted: the selected one, else the first or last.
  openAt: (direction: "next" | "previous") => void;
  move: (direction: "next" | "previous") => void;
  highlight: (id: string | undefined) => void;
  // Enter in the input: chooses the highlighted option.
  enter: (event: KeyboardEvent) => void;
  choose: (value: string, label: string) => void;
  remove: (value: string) => void;
  removeLast: () => void;
  clear: () => void;
  // Names a value, for an option the root can't read a label from: the root reads each rendered option's
  // `data-value` and `data-label` itself, and keeps the label after the option is gone, for the selected value.
  registerLabel: (value: string, label: string) => void;
};

export const combobox = createContext<Accessor<ComboboxContext>>();

// Everything ComboboxRoot and AutocompleteRoot take, for the root both of them render.
export type InputListRootProps = {
  kind: "combobox" | "autocomplete";
  mode?: AutocompleteMode;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  filter?: (label: string, query: string) => boolean;
  autoHighlight?: boolean;
  loopFocus?: boolean;
  openOnInputClick?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  items?: ComboboxItemLabel[];
  loading?: boolean;
  children?: JSX.Element;
};

// The root ComboboxRoot and AutocompleteRoot render. Not meant to be used directly.
export function InputListRoot(props: InputListRootProps) {
  function labelOf(value: string): string | undefined {
    return labels().get(value);
  }
  function mounted(): boolean {
    return state().mounted() || neededEarly();
  }
  // The app's handlers are called in a change of their own (`onFlush`), never in the change that updates this
  // component: a handler that writes something a loading question reads (`query := text` with
  // `results = await search(query)`) holds its change until the answer lands, and the input, the popup and the
  // highlight would be held with it.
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
  // Every open or close, whoever made it: the highlight and inline preview start over.
  const opened = action(function* (next: boolean): Generator<unknown, void, any> {
    setActiveId(undefined);
    setActiveValue(undefined);
    setPreview(undefined);
    notifyOpen(next);
  });
  const endEcho = action(function* (text: string): Generator<unknown, void, any> {
    // Tested through a local: narrowing `echo` itself would type the write below as `string` (rx-tsc).
    const shown = echo();
    if (shown === text) {
      setEcho(undefined);
    }
  });
  const reportInput = action(function* (text: string): Generator<unknown, void, any> {
    if (props.onInputValueChange && text !== shownText()) {
      const report = props.onInputValueChange;
      // A controlled input goes on showing the text until the app's change for it has landed, whatever the app wrote
      // (the text, something else, nothing): the app is told a change later, and its write may wait for a question
      // that reads it. `echo` is cleared once that change settles, never in it: a write there would join its hold,
      // and the next keystroke's `echo` with it. A newer keystroke's `echo` is left for its own change to clear.
      if (props.inputValue !== undefined) {
        setEcho(text);
      }
      onFlush(() => {
        report(text);
        onSettled(() => {
          endEcho(text);
        });
      });
    }
  });
  // Opens or closes, leaving the input's text alone.
  const writeOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    state().setOpen(next);
  });
  // Closing without choosing puts a single combobox's selection back in the input.
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next && (isDisabled() || isReadOnly())) {
      return;
    }
    // Tested through a local: narrowing `typed` itself would type the write below as `string` (rx-tsc).
    const editing = typed() !== undefined;
    if (!next && !isAutocomplete() && !isMultiple() && editing) {
      setTyped(undefined);
      reportInput(selectedLabel());
    }
    writeOpen(next);
  });
  const dismiss = action(function* (): Generator<unknown, void, any> {
    setOpen(false);
  });
  // The popup is anchored to the chips container when there is one, else to the input.
  const writeInput = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setInputSignal(element);
    if (chips() === undefined) {
      state().setTrigger(element);
    }
  });
  const writeChips = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setChipsSignal(element);
    state().setTrigger(element);
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    setFocused(true);
  });
  const writeList = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setListSignal(element);
  });
  const writeButton = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setButtonSignal(element);
  });
  const writeClear = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setClearButton(element);
  });
  const changeInput = action(function* (text: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    setPreview(undefined);
    setTyped(text);
    setActiveId(undefined);
    setActiveValue(undefined);
    reportInput(text);
    // Emptying a single combobox's input clears its selection, as in Base UI.
    if (text === "" && !isAutocomplete() && !isMultiple() && currentSingle() !== null) {
      setSingle(null);
      notifyValue(null);
    }
    writeOpen(true);
  });
  // Highlights an option. Inline completion (modes "inline" and "both") follows the keyboard, not the pointer.
  const activate = action(function* (id: string | undefined, inline: boolean): Generator<unknown, void, any> {
    setActiveId(id);
    setActiveValue(itemValueById(host(), id));
    setAutoHighlighted(false);
    scrollItemIntoView(host(), id);
    setPreview(
      inline && (mode() === "inline" || mode() === "both") && id !== undefined
        ? itemLabel(host(), id)
        : undefined,
    );
  });
  const highlight = action(function* (id: string | undefined): Generator<unknown, void, any> {
    activate(id, false);
  });
  const move = action(function* (direction: "next" | "previous"): Generator<unknown, void, any> {
    activate(adjacentItemId(host(), activeId(), direction, loop()), true);
  });
  const openAt = action(function* (direction: "next" | "previous"): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const current = itemIdByValue(host(), selected().length > 0 ? selected()[0] : undefined);
    writeOpen(true);
    activate(current ?? adjacentItemId(host(), undefined, direction, loop()), true);
  });
  const enter = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (!isOpen()) {
      return;
    }
    if (activeId() !== undefined) {
      event.preventDefault();
      clickItem(host(), activeId());
    } else {
      if (isAutocomplete()) {
        writeOpen(false);
      }
    }
  });
  const choose = action(function* (value: string, label: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    setPreview(undefined);
    if (isAutocomplete()) {
      setTyped(label);
      reportInput(label);
      writeOpen(false);
    } else {
      if (isMultiple()) {
        const next = isSelected(value)
          ? selected().filter((other) => other !== value)
          : [...selected(), value];
        setMany(next);
        notifyValues(next);
        setTyped("");
        reportInput("");
      } else {
        if (currentSingle() !== value) {
          setSingle(value);
          notifyValue(value);
        }
        setTyped(undefined);
        reportInput(label);
        writeOpen(false);
      }
    }
  });
  const remove = action(function* (value: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly() || !isSelected(value)) {
      return;
    }
    const next = selected().filter((other) => other !== value);
    setMany(next);
    notifyValues(next);
  });
  const removeLast = action(function* (): Generator<unknown, void, any> {
    if (selected().length > 0) {
      remove(selected()[selected().length - 1]);
    }
  });
  const clear = action(function* (): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    setPreview(undefined);
    setActiveId(undefined);
    setActiveValue(undefined);
    if (isMultiple() && selected().length > 0) {
      setMany([]);
      notifyValues([]);
    } else {
      if (!isAutocomplete() && !isMultiple() && currentSingle() !== null) {
        setSingle(null);
        notifyValue(null);
      }
    }
    setTyped(isAutocomplete() || isMultiple() ? "" : undefined);
    reportInput("");
    focusElement(input());
  });
  const highlightFirst = action(function* (): Generator<unknown, void, any> {
    highlight(adjacentItemId(host(), undefined, "next", false));
    setAutoHighlighted(true);
  });
  // The options changed: a filter, or new options from a server. The highlighted option may be gone (or, as a guard,
  // its element may now carry another value), so the highlight moves to the option with its value, or, when it was
  // `autoHighlight`'s, to the new first option. Without either it goes: `aria-activedescendant` never
  // names an option that isn't there, and Enter never chooses an option the user didn't highlight.
  const itemsChanged = action(function* (count: number): Generator<unknown, void, any> {
    setVisibleCount(count);
    const first =
      (props.autoHighlight ?? false) && isOpen() && query() !== ""
        ? adjacentItemId(host(), undefined, "next", false)
        : undefined;
    // Tested through a local: narrowing `activeId` itself would type the write below as `string` (rx-tsc).
    const current = activeId();
    if (autoHighlighted() || (current === undefined && first !== undefined)) {
      setActiveId(first);
      setActiveValue(itemValueById(host(), first));
      setAutoHighlighted(first !== undefined);
    } else {
      if (current !== undefined && itemValueById(host(), current) !== activeValue()) {
        const again = itemIdByValue(host(), activeValue());
        setActiveId(again);
        if (again === undefined) {
          setActiveValue(undefined);
        }
      }
    }
  });
  const setHiddenInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    if (f()) {
      f()!.setInput(element);
    }
  });
  // A highlight set while the popup was hidden (ArrowDown on the closed input) is scrolled to once it shows.
  const shown = action(function* (): Generator<unknown, void, any> {
    scrollItemIntoView(host(), activeId());
  });
  const f = useContext(field);
  const [single, setSingle] = createSignal<string | null>(untrack(() => props.defaultValue ?? null));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const initialMany = createMemo(() => untrack(() => [...(props.defaultValues ?? [])]));
  const [many, setMany] = createSignal<string[] | undefined>(undefined);
  // What the user typed; undefined while a single combobox's input shows its selection.
  const [typed, setTyped] = createSignal<string | undefined>(untrack(() => props.defaultInputValue));
  // Inline completion: the highlighted option's label, shown in the input until the user types again.
  const [preview, setPreview] = createSignal<string | undefined>(undefined);
  // What was typed into a controlled input, shown until `inputValue` has caught up with it.
  const [echo, setEcho] = createSignal<string | undefined>(undefined);
  const [activeId, setActiveId] = createSignal<string | undefined>(undefined);
  // The highlighted option's value: the highlight stays on it when its option is replaced (new options from a server).
  const [activeValue, setActiveValue] = createSignal<string | undefined>(undefined);
  // Whether the highlight was put on the first option by `autoHighlight`, not by the user.
  const [autoHighlighted, setAutoHighlighted] = createSignal<boolean>(false);
  const [visibleCount, setVisibleCount] = createSignal(0);
  const [focused, setFocused] = createSignal<boolean>(false);
  const [input, setInputSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [list, setListSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [chips, setChipsSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [button, setButtonSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [clearButton, setClearButton] = createSignal<HTMLElement | undefined>(undefined);
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => opened,
  );
  const isAutocomplete = createMemo(() => props.kind === "autocomplete");
  const mode = createMemo(() => (isAutocomplete() ? (props.mode ?? "list") : "list"));
  const isMultiple = createMemo(() => !isAutocomplete() && (props.multiple ?? false));
  const currentSingle = createMemo(() => (props.value !== undefined ? props.value : single()));
  const selected = createMemo(() =>
    isAutocomplete()
      ? []
      : isMultiple()
        ? (props.values ?? many() ?? initialMany())
        : currentSingle() === null
          ? []
          : [currentSingle()!],
  );
  // `items` and `loading` are often read from an answer that can fail (`items={results}`): a failure there is the
  // app's to show, in its `errored` region around the list, not a reason for the root to fail.
  const safe: InputListRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["items", "loading"],
    [],
  );
  const givenLabels = createMemo(() => safe.items ?? []);
  const isLoading = createMemo(() => safe.loading ?? false);
  // Where the options are found: the popup, which stays while an app's `errored` or `loading` region replaces the
  // list inside it; the list itself when there is no popup.
  const host = createMemo(() => state().popup ?? list());
  const [labels, registerLabel] = createLabels(givenLabels, host);
  const isSelected = createKeyTest(selected);
  const isHighlighted = createKeyTest(createMemo(() => (activeId() === undefined ? [] : [activeId()!])));
  const selectedLabel = createMemo<string>(
    () =>
      (!isAutocomplete() && !isMultiple() && currentSingle() !== null
        ? (labelOf(currentSingle()!) ?? currentSingle())
        : "")!,
  );
  const shownText = createMemo(() => echo() ?? props.inputValue ?? typed() ?? selectedLabel());
  const inputValue = createMemo(() => preview() ?? shownText());
  const filtering = createMemo(() => mode() === "list" || mode() === "both");
  const showsSelection = createMemo(
    () => !isAutocomplete() && !isMultiple() && currentSingle() !== null && shownText() === selectedLabel(),
  );
  const query = createMemo(() => (filtering() && !showsSelection() ? shownText() : ""));
  const isOpen = createMemo(() => state().open);
  const isDisabled = createMemo(() => (props.disabled ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => props.readOnly ?? false);
  const isRequired = createMemo(() => props.required ?? false);
  const loop = createMemo(() => latest(() => props.loopFocus) ?? true);
  const listId = createId("combobox-list");
  const hiddenName = createMemo(() =>
    isAutocomplete() ? undefined : (latest(() => props.name) ?? f()?.name),
  );
  // Focus renders the options, a step before the user can search them: the first key may start a request, and an
  // option first rendered in that change would wait for its answer.
  // The empty string is how an app often says that nothing is chosen: it isn't worth building every option for.
  const neededEarly = createOnce(
    createMemo(() => focused() || selected().some((value) => value !== "" && labelOf(value) === undefined)),
  );
  const setInput = createRef(writeInput);
  const setChips = createRef(writeChips);
  const setList = createRef(writeList);
  const setButton = createRef(writeButton);
  const setClear = createRef(writeClear);
  createOutsidePress(
    isOpen,
    createMemo(() => [state().popup, input(), chips(), button(), clearButton()]),
    dismiss,
  );
  createOnShow(
    createMemo(() => state().popup),
    shown,
  );
  // The options are counted from the DOM: an option that doesn't match isn't rendered.
  createItemObserver(host, itemsChanged);
  // The input's text is written by this, not by a `value` prop: see createInputValue.
  createInputValue(input, inputValue);
  const shared = createFields(
    createMemo(() => ({
      ...state(),
      mounted: mounted,
      setOpen: setOpen,
      kind: props.kind,
      mode: mode(),
      listId: listId,
      multiple: isMultiple(),
      selected: selected(),
      isSelected: isSelected,
      labelOf: labelOf,
      inputValue: inputValue(),
      query: query(),
      filtering: filtering(),
      filter: props.filter,
      activeId: activeId(),
      isHighlighted: isHighlighted,
      visibleCount: visibleCount(),
      loading: isLoading(),
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      openOnInputClick: props.openOnInputClick ?? true,
      input: input(),
      list: list(),
      setInput: setInput,
      setList: setList,
      setChips: setChips,
      setButton: setButton,
      setClear: setClear,
      focus: focus,
      changeInput: changeInput,
      openAt: openAt,
      move: move,
      highlight: highlight,
      enter: enter,
      choose: choose,
      remove: remove,
      removeLast: removeLast,
      clear: clear,
      registerLabel: registerLabel,
    })),
  );
  // `autoHighlight`: once the options have been filtered for new input, the first one is highlighted. In a change of
  // its own (`onFlush`): text the app holds until its server answers would hold the highlight with it.
  watch(
    () => [query()] as const,
    ([$0]) => {
      if ((props.autoHighlight ?? false) && isOpen() && $0 !== "") {
        onFlush(() => {
          highlightFirst();
        });
      }
    },
  );
  watch(
    () => [selected(), inputValue()] as const,
    ([$0, $1]) => {
      if (f()) {
        f()!.setValue(isAutocomplete() ? $1 : isMultiple() ? $0 : $0.length > 0 ? $0[0] : null);
      }
    },
  );
  return (
    <ComboboxProvider value={shared}>
      <>
        {props.children}
        <Show when={hiddenName() !== undefined || (f() !== undefined && !isAutocomplete())}>
          <input
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={isMultiple() ? undefined : hiddenName()}
            value={selected().join(",")}
            required={isRequired()}
            disabled={isDisabled()}
            ref={setHiddenInput}
          />
        </Show>
        <Show when={isMultiple() && hiddenName() !== undefined}>
          <For each={selected()}>
            {(entry) => <input type="hidden" name={hiddenName()} value={entry} disabled={isDisabled()} />}
          </For>
        </Show>
      </>
    </ComboboxProvider>
  );
}

export type ComboboxRootProps = {
  // Single selection: the selected value, null for none.
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  // Any number of values may be selected; they are then `values`, `defaultValues` and `onValuesChange`.
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  // The input's text. By default it shows the selected option's label (single) or what was typed (multiple).
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Whether an option labelled `label` matches what was typed. Default: case- and accent-insensitive "contains".
  filter?: (label: string, query: string) => boolean;
  // Highlight the first matching option as the user types. Default: false.
  autoHighlight?: boolean;
  // Whether the arrow keys go from the last option back to the input, and on to the first. Default: true.
  loopFocus?: boolean;
  // Whether a click in the input opens the list. Default: true.
  openOnInputClick?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot) the selected value is submitted with a <form>; with `multiple`,
  // one entry per value.
  name?: string;
  // The label of each value, when it must be known before the option has rendered.
  items?: ComboboxItemLabel[];
  // Whether the options are being fetched (`pending? results` for `results = await search(query)`): ComboboxEmpty
  // stays empty, the list is `aria-busy`, and the popup and list carry `data-loading`.
  loading?: boolean;
  children?: JSX.Element;
};

export function ComboboxRoot(props: ComboboxRootProps) {
  return (
    <InputListRoot
      kind="combobox"
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      multiple={props.multiple}
      values={props.values}
      defaultValues={props.defaultValues}
      onValuesChange={props.onValuesChange}
      inputValue={props.inputValue}
      defaultInputValue={props.defaultInputValue}
      onInputValueChange={props.onInputValueChange}
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      filter={props.filter}
      autoHighlight={props.autoHighlight}
      loopFocus={props.loopFocus}
      openOnInputClick={props.openOnInputClick}
      disabled={props.disabled}
      readOnly={props.readOnly}
      required={props.required}
      name={props.name}
      items={props.items}
      loading={props.loading}
    >
      {props.children}
    </InputListRoot>
  );
}

// The state attributes the input, trigger, clear button and value share.
function comboboxState(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "data-popup-open": c().open ? "" : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    "data-readonly": c().readOnly ? "" : undefined,
    "data-required": c().required ? "" : undefined,
  }));
}

// Spread on an <input>. There is no `value` among these props: the root writes the input's text itself, to the
// element the `ref` registers, and only when the text changes (createInputValue in ../internal/impl/listbox.ts).
export function comboboxInput(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().changeInput(event.currentTarget.value);
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    c().focus();
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (c().openOnInputClick && !c().open) {
      c().setOpen(true);
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction: "next" | "previous" = event.key === "ArrowDown" ? "next" : "previous";
      if (c().open) {
        c().move(direction);
      } else {
        c().openAt(direction);
      }
    } else {
      if (event.key === "Enter") {
        c().enter(event);
      } else {
        if (event.key === "Escape") {
          if (c().open) {
            event.preventDefault();
            c().setOpen(false);
          }
        } else {
          if (event.key === "Tab") {
            if (c().open) {
              c().setOpen(false);
            }
          } else {
            if (event.key === "Backspace" && c().multiple && event.currentTarget.value === "") {
              c().removeLast();
            }
          }
        }
      }
    }
  });
  const state = comboboxState(c);
  return createMemo<PartProps>(() => ({
    type: "text",
    role: "combobox",
    autocomplete: "off",
    "aria-autocomplete": c().mode,
    "aria-expanded": c().open ? "true" : "false",
    "aria-haspopup": "listbox",
    "aria-controls": c().listId,
    "aria-activedescendant": c().open ? c().activeId : undefined,
    "aria-readonly": c().readOnly ? "true" : undefined,
    disabled: c().disabled ? true : undefined,
    readonly: c().readOnly ? true : undefined,
    ref: c().setInput,
    onFocus: focus,
    onInput: input,
    onClick: click,
    onKeyDown: keyDown,
    ...state(),
  }));
}

export function ComboboxInput(props: InputProps) {
  // An autocomplete's input is its value: it carries the name and the constraints the field validates.
  const setFieldInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    if (f() && c().kind === "autocomplete") {
      f()!.setInput(element);
    }
  });
  const c = useContext(combobox);
  const f = useContext(field);
  const inField = fieldControlProps(f);
  const own = comboboxInput(c);
  const isAutocomplete = createMemo(() => c().kind === "autocomplete");
  const fieldName = createMemo(() => f()?.name);
  const required = createMemo(() => c().required);
  const forAutocomplete = createMemo(() =>
    isAutocomplete()
      ? { name: fieldName(), required: required() ? true : undefined, ref: setFieldInput }
      : {},
  );
  const withField = createMemo(() => mergeProps(mergeProps(inField(), own()), forAutocomplete()));
  const merged = createMemo(() => latest(() => mergeProps(withField(), props)));
  return <input {...merged()} />;
}

// A <button> beside the input that toggles the list. Not a `popovertarget` button: that would make it the
// popup's anchor, and the popup belongs under the input.
export function comboboxTrigger(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  const down = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }
    setOpenedOnDown(false);
    if (event.pointerType !== "mouse" || event.ctrlKey || c().open || c().disabled || c().readOnly) {
      return;
    }
    // Capture the opening gesture so a release over an option cannot choose it.
    capturePointer(event.currentTarget, event.pointerId);
    setOpeningPointer(event.pointerId);
    setOpenedOnDown(true);
    c().setOpen(true);
    focusElement(c().input);
  });
  const up = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.pointerId !== openingPointer()) {
      return;
    }
    setOpeningPointer(-1);
    const box = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX >= box.right ||
      event.clientY < box.top ||
      event.clientY >= box.bottom
    ) {
      c().setOpen(false);
    }
  });
  const cancel = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.pointerId !== openingPointer()) {
      return;
    }
    setOpeningPointer(-1);
    c().setOpen(false);
  });
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    // A virtual click (keyboard, assistive technology or .click()) has no preceding press.
    const handled = openedOnDown();
    if (handled && event.detail > 0) {
      setOpenedOnDown(false);
      return;
    }
    if (event.button !== 0 || event.ctrlKey) {
      return;
    }
    c().setOpen(!c().open);
    focusElement(c().input);
  });
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const [openingPointer, setOpeningPointer] = createSignal(-1);
  const [openedOnDown, setOpenedOnDown] = createSignal(false);
  const state = comboboxState(c);
  return createMemo<PartProps>(() => ({
    type: "button",
    tabindex: "-1",
    "aria-haspopup": "listbox",
    "aria-expanded": c().open ? "true" : "false",
    "aria-controls": c().listId,
    disabled: c().disabled ? true : undefined,
    ref: c().setButton,
    onPointerDown: down,
    onPointerUp: up,
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
    onMouseDown: mouseDown,
    onClick: press,
    ...state(),
  }));
}

export function ComboboxTrigger(props: ButtonProps) {
  const c = useContext(combobox);
  const own = comboboxTrigger(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export function comboboxClear(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const press = action(function* (): Generator<unknown, void, any> {
    c().clear();
  });
  const state = comboboxState(c);
  return createMemo<PartProps>(() => ({
    type: "button",
    tabindex: "-1",
    disabled: c().disabled ? true : undefined,
    ref: c().setClear,
    onMouseDown: mouseDown,
    onClick: press,
    ...state(),
  }));
}

// Clears the selection and the input. Rendered only while there is something to clear, unless `keepMounted`.
export function ComboboxClear(props: { keepMounted?: boolean } & ButtonProps) {
  const c = useContext(combobox);
  const own = comboboxClear(c);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["keepMounted"])));
  const shown = createMemo(
    () =>
      latest(() => (props.keepMounted === undefined ? false : props.keepMounted)) ||
      c().selected.length > 0 ||
      c().inputValue !== "",
  );
  return (
    <Show when={shown()}>
      <button {...merged()}>{props.children}</button>
    </Show>
  );
}

export type ComboboxValueProps = {
  // Shown while nothing is selected (the value then carries `data-placeholder`).
  placeholder?: string;
} & SpanProps;

// The selected option's label (labels joined by ", " when `multiple`); an autocomplete's input text.
export function ComboboxValue(props: ComboboxValueProps) {
  const c = useContext(combobox);
  const text = createMemo(() =>
    c().kind === "autocomplete"
      ? c().inputValue
      : c()
          .selected.map((value) => c().labelOf(value) ?? value)
          .join(", "),
  );
  const isEmpty = createMemo(() => text() === "");
  const state = comboboxState(c);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ "data-placeholder": isEmpty() ? "" : undefined, ...state() }, props, [
        "placeholder",
      ]),
    ),
  );
  return <span {...merged()}>{isEmpty() ? (props.placeholder ?? "") : text()}</span>;
}

export type ComboboxPopupProps = {
  // Which side of the input it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the input it lines up with. Default: "start".
  align?: "start" | "center" | "end";
  // Gap between input and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

// The popup: a `popover="manual"` element anchored to the input (or ComboboxChips) and at least as wide as it
// (`min-width: anchor-size(width)`). Style it with `:popover-open` and `@starting-style`. A press inside it keeps
// focus in the input.
export function comboboxPopup(
  c: Accessor<ComboboxContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const base = popoverPopupProps(c, "manual", place, () => "bottom", "start");
  const empty = createMemo(() => c().visibleCount === 0);
  return createMemo<PartProps>(() => ({
    ...base(),
    style: { ...base().style, "min-width": "anchor-size(width)" },
    "data-empty": empty() ? "" : undefined,
    "data-loading": c().loading ? "" : undefined,
    onMouseDown: mouseDown,
  }));
}

export function ComboboxPopup(props: ComboboxPopupProps) {
  const c = useContext(combobox);
  const own = comboboxPopup(c, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return (
    <div {...merged()}>
      <Show when={c().mounted()}>
        <Loading fallback={null}>{props.children}</Loading>
      </Show>
    </div>
  );
}

export function comboboxList(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  const empty = createMemo(() => c().visibleCount === 0);
  return createMemo<PartProps>(() => ({
    id: c().listId,
    role: "listbox",
    "aria-multiselectable": c().multiple ? "true" : undefined,
    "aria-busy": c().loading ? "true" : undefined,
    "data-empty": empty() ? "" : undefined,
    "data-loading": c().loading ? "" : undefined,
    ref: c().setList,
  }));
}

export function ComboboxList(props: DivProps) {
  const c = useContext(combobox);
  const own = comboboxList(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

export type ComboboxGroupContext = {
  labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
};

export const comboboxGroup = createContext<Accessor<ComboboxGroupContext | undefined>>(() => undefined);

export type ComboboxItemContext = {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
};

export const comboboxItemState = createContext<Accessor<ComboboxItemContext>>();

export type ComboboxItemProps = {
  value: string;
  // The text the filter matches and the input shows once chosen. Default: the option's text.
  label?: string;
  disabled?: boolean;
} & DivProps;

export function comboboxItem(
  c: Accessor<ComboboxContext>,
  id: Accessor<string>,
  value: Accessor<string>,
  label: Accessor<string>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const click = action(function* (): Generator<unknown, void, any> {
    if (!disabled()) {
      c().choose(value(), label());
    }
  });
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const pointerMove = action(function* (): Generator<unknown, void, any> {
    if (!disabled() && c().activeId !== id()) {
      c().highlight(id());
    }
  });
  const isSelected = createMemo(() => c().isSelected(value()));
  const highlighted = createMemo(() => c().isHighlighted(id()));
  const isAutocomplete = createMemo(() => c().kind === "autocomplete");
  return createMemo<PartProps>(() => ({
    id: id(),
    role: "option",
    "aria-selected": isAutocomplete() ? undefined : isSelected() ? "true" : "false",
    "aria-disabled": disabled() ? "true" : undefined,
    "data-bisque-item": "",
    "data-value": value(),
    "data-label": label(),
    "data-selected": isSelected() ? "" : undefined,
    "data-highlighted": highlighted() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    onClick: click,
    onMouseDown: mouseDown,
    onPointerMove: pointerMove,
  }));
}

// An option. It hides itself (it isn't rendered) while it doesn't match what was typed.
export function ComboboxItem(props: ComboboxItemProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const setText = action(function* (next: string): Generator<unknown, void, any> {
    writeText(next);
  });
  const c = useContext(combobox);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [text, writeText] = createSignal<string | undefined>(undefined);
  const id = createId("combobox-item");
  const isDisabled = createMemo(() => props.disabled ?? false);
  const label = createMemo(
    () =>
      latest(() => props.label) ??
      (text() !== undefined && text() !== "" ? text()! : latest(() => props.value)),
  );
  const visible = createMemo(() => !c().filtering || matchesFilter(c().filter, label(), c().query));
  const isSelected = createMemo(() => c().isSelected(props.value));
  const highlighted = createMemo(() => c().isHighlighted(id));
  const own = comboboxItem(
    c,
    () => id,
    createMemo(() => latest(() => props.value)),
    label,
    isDisabled,
  );
  const withRef = createMemo(() => mergeProps(own(), { ref: setElement }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(withRef(), withoutHandlers(props, isDisabled()), ["value", "label", "disabled"]),
    ),
  );
  // The root reads the label from the option's `data-label` (createLabels): it isn't registered from here.
  watch(
    () => [element()] as const,
    ([$0]) => {
      if ($0) {
        setText(elementText($0));
      }
    },
  );
  return (
    <ComboboxItemStateProvider
      value={createMemo(() => ({
        selected: isSelected(),
        highlighted: highlighted(),
        disabled: isDisabled(),
      }))}
    >
      <Show when={visible()}>
        <div {...merged()}>{props.children}</div>
      </Show>
    </ComboboxItemStateProvider>
  );
}

// Shown while its option is selected, unless `keepMounted`.
export function ComboboxItemIndicator(props: { keepMounted?: boolean } & SpanProps) {
  const item = useContext(comboboxItemState);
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

// Groups options under a label. Hidden while none of its options match.
export function ComboboxGroup(props: DivProps) {
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const writeElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(el);
  });
  const setCount = action(function* (n: number): Generator<unknown, void, any> {
    writeCount(n);
  });
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [count, writeCount] = createSignal(0);
  const setElement = createRef(writeElement);
  createItemObserver(element, setCount);
  const merged = createMemo(() =>
    latest(() =>
      mergeProps(
        {
          role: "group",
          "aria-labelledby": labelId(),
          hidden: count() === 0 ? true : undefined,
          ref: setElement,
        },
        props,
      ),
    ),
  );
  return (
    <ComboboxGroupProvider value={createMemo(() => ({ labelId: labelId(), setLabelId: setLabelId }))}>
      <div {...merged()}>{props.children}</div>
    </ComboboxGroupProvider>
  );
}

export function ComboboxGroupLabel(props: DivProps) {
  const group = useContext(comboboxGroup);
  const id = createId("combobox-group-label");
  const merged = createMemo(() => latest(() => mergeProps({ id: id }, props)));
  // No cleanup: a label removed with a `for` row can't call an action from a cleanup, and its group goes with it.
  watch(
    () => [],
    () => {
      if (group()) {
        group()!.setLabelId(id);
      }
    },
  );
  return <div {...merged()}>{props.children}</div>;
}

// Its children show while no option matches, except while the options are `loading`: "no results" isn't shown
// for an answer that hasn't come. The element stays, so screen readers announce the change.
export function ComboboxEmpty(props: DivProps) {
  const c = useContext(combobox);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "status", "aria-live": "polite", "aria-atomic": "true" }, props)),
  );
  return (
    <div {...merged()}>
      <Show when={c().visibleCount === 0 && !c().loading}>{props.children}</Show>
    </div>
  );
}

// A polite live region for a message about the list ("3 results", "Loading…").
export function ComboboxStatus(props: DivProps) {
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "status", "aria-live": "polite", "aria-atomic": "true" }, props)),
  );
  return <div {...merged()}>{props.children}</div>;
}

export function ComboboxSeparator(props: DivProps) {
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "separator", "aria-orientation": "horizontal" }, props)),
  );
  return <div {...merged()}>{props.children}</div>;
}

// Multiple selection: the container of the chips and the input. The popup is positioned against it.
export function ComboboxChips(props: DivProps) {
  const setChips = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    c().setChips(element);
  });
  const c = useContext(combobox);
  const merged = createMemo(() => latest(() => mergeProps({ ref: setChips }, props)));
  return <div {...merged()}>{props.children}</div>;
}

export type ComboboxChipContext = { value: string };

export const comboboxChip = createContext<Accessor<ComboboxChipContext>>();

// One selected value. Render one per value from the `combobox` context's `selected` (or your own `values`).
export function ComboboxChip(props: { value: string } & DivProps) {
  const c = useContext(combobox);
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(
        { "data-disabled": disabled() ? "" : undefined, "data-readonly": readOnly() ? "" : undefined },
        props,
        ["value"],
      ),
    ),
  );
  return (
    <ComboboxChipProvider value={createMemo(() => ({ value: props.value }))}>
      <div {...merged()}>{props.children}</div>
    </ComboboxChipProvider>
  );
}

export function comboboxChipRemove(
  c: Accessor<ComboboxContext>,
  value: Accessor<string>,
): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const press = action(function* (): Generator<unknown, void, any> {
    c().remove(value());
  });
  const inert = createMemo(() => c().disabled || c().readOnly);
  return createMemo<PartProps>(() => ({
    type: "button",
    tabindex: "-1",
    disabled: inert() ? true : undefined,
    onMouseDown: mouseDown,
    onClick: press,
  }));
}

// Removes its chip's value from the selection.
export function ComboboxChipRemove(props: ButtonProps) {
  const c = useContext(combobox);
  const chip = useContext(comboboxChip);
  const own = comboboxChipRemove(
    c,
    createMemo(() => chip().value),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function comboboxArrow(c: Accessor<ComboboxContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-side": c().placement?.side,
    style: arrowStyle(c().placement),
  }));
}

export function ComboboxArrow(props: DivProps) {
  const c = useContext(combobox);
  const own = comboboxArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const ComboboxProvider = combobox;
const ComboboxItemStateProvider = comboboxItemState;
const ComboboxGroupProvider = comboboxGroup;
const ComboboxChipProvider = comboboxChip;
