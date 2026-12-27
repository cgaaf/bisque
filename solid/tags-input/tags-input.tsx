// Generated from src/tags-input/tags-input.rx: change that.

// A text input that turns what is typed into a list of removable tags: free text, no option list. Base UI has no
// such component and the APG has no exact pattern; the behaviour follows the tags inputs of Ark UI, Bits UI and
// Melt UI, with React Aria's TagGroup as the guide for the keys that move between and remove tags.
//
// Platform first: there is no native tags input. A plain `<input>` gives text entry, paste, IME composition,
// caret movement, the form's Enter, and focus; the family adds the list, the keys between the input and the tags,
// the splitting at a delimiter, and the form wiring (one hidden input per tag).
//
// Focus never leaves the input. A tag is *highlighted* (`data-highlighted`), not focused, and each highlight and
// removal is announced through a polite live region the root renders. This is neither roving focus nor
// `aria-activedescendant`: a focusable tag needs a role (option, row, gridcell) whose required container can't
// also hold the text box, so it would need a list part around the tags alone; and `aria-activedescendant` on a
// text box means an `aria-controls` to such a container as well. Keeping focus in the input is what Combobox
// does too, and it keeps the input the one control a FieldLabel names, that blur, `addOnBlur` and Field's
// touched state follow, and that the remove buttons (pressed without taking focus) leave alone.
//
// Keys, in the input. They are the browser's own unless a tag is highlighted or the caret is at the very start:
//   - Enter adds the text as a tag (and is left to the form when the input is empty); typing or pasting the
//     delimiter finishes an entry. Nothing is added while an IME composition is in progress.
//   - Backspace with the caret at the start highlights the last tag; ArrowLeft there does the same.
//   - With a tag highlighted: ArrowLeft/ArrowRight move the highlight (past the last tag, back to the text),
//     Home goes to the first tag, End and Escape back to the text, Backspace removes the tag and highlights the
//     one before it, Delete removes it and highlights the one after. Typing clears the highlight.
// An entry that is refused (a duplicate, one past `max`, one `validate` rejects) stays in the input to be
// corrected, and `onValueInvalid` says why.
//
// Not here: editing a tag in place (Ark's double-click edit), and right-to-left arrow keys (ArrowLeft always
// moves toward the first tag).
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createProjection,
  createSignal,
  latest,
  omit,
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
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { focusElement } from "../internal/dom.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { createInputValue } from "../../src/internal/impl/listbox.ts";
import { createFormReset, setInputValue, sameValue, isEmptyView } from "../../src/internal/impl/field.ts";
import {
  splitTyped,
  splitPasted,
  planEntries,
  leftoverText,
  withoutIndex,
  caretAtStart,
  textWithPaste,
  pastedText,
} from "../../src/internal/impl/tags-input.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import { field, type FieldContext, fieldControlProps, fieldStateAttributes } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type SpanProps,
  type InputProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// Why an entry was refused: it is already a tag ("duplicate"), there are `max` tags ("max"), or `validate`
// returned false ("invalid").
export type TagsInputInvalidReason = import("../../src/internal/impl/tags-input.ts").TagsInputInvalidReason;

export type TagsInputInvalidDetails = import("../../src/internal/impl/tags-input.ts").TagsInputInvalidDetails;

// One tag: its position in the value, and the value there.
export type TagsInputItem = { index: number; value: string };

// What the live region says. Defaults: "<value>, press Backspace or Delete to remove" (just "<value>" when
// read-only), "<value> removed", "All tags removed".
export type TagsInputMessages = {
  highlighted?: (value: string) => string;
  removed?: (value: string) => string;
  cleared?: string;
};

export type TagsInputContext = {
  value: string[];
  // The value as rows, for `for tag in c.tags { <TagsInputTag index={tag.index}> … }`.
  tags: TagsInputItem[];
  // What the input shows.
  inputValue: string;
  // The highlighted tag's index; undefined while the caret is in the text.
  highlightedIndex: number | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  addOnPaste: boolean;
  field: FieldContext | undefined;
  setInput: (element: HTMLInputElement) => void;
  // The input's text changed; `composing` while an IME composition is in progress.
  changeText: (text: string, composing: boolean) => void;
  // Enter: adds `text`.
  submit: (text: string) => void;
  // A paste with `addOnPaste`: `text` is the input's text with the paste in it; every entry in it is added.
  paste: (text: string) => void;
  // The input lost focus with `text` in it.
  blurred: (text: string) => void;
  highlight: (index: number | undefined) => void;
  // Removes the tag at `index`, then highlights the one before it, the one after it, or none.
  removeAt: (index: number, then: "previous" | "next" | "none") => void;
  clear: () => void;
  focusInput: () => void;
};

export const tagsInput = createContext<Accessor<TagsInputContext>>();

export type TagsInputRootProps = {
  // The tags. Pass it with `onValueChange` to control them.
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  // The input's text. Pass it with `onInputValueChange` to control it.
  inputValue?: string;
  onInputValueChange?: (value: string) => void;
  // The most tags there may be; an entry past it is refused.
  max?: number;
  // Whether the same text may be a tag twice. Default: false.
  allowDuplicates?: boolean;
  // Typing or pasting it finishes an entry; null for none. Default: ",".
  delimiter?: string | null;
  // Add what was typed when the input loses focus. Default: false.
  addOnBlur?: boolean;
  // Add everything pasted at once, split at the delimiter and at line breaks, the last part included. Without it
  // a paste is typed text: the parts before a delimiter are added and the rest stays. Default: false.
  addOnPaste?: boolean;
  // Whether an entry may be a tag. Called synchronously as an entry is added: a plain function, not an action.
  validate?: (value: string) => boolean;
  // Called for each refused entry, with the entry and why.
  onValueInvalid?: (details: TagsInputInvalidDetails) => void;
  disabled?: boolean;
  readOnly?: boolean;
  // Whether at least one tag is needed for the form to be valid.
  required?: boolean;
  // With a name (or inside a named FieldRoot) each tag is submitted with a <form>, one entry per tag.
  name?: string;
  // What the live region announces.
  messages?: TagsInputMessages;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;

function indexed(values: string[]): TagsInputItem[] {
  return values.map((value, index) => ({ index: index, value: value }));
}

// The state attributes every part carries.
function tagsInputState(c: Accessor<TagsInputContext>): Accessor<PartProps> {
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  const required = createMemo(() => c().required);
  return createMemo<PartProps>(() => ({
    "data-disabled": disabled() ? "" : undefined,
    "data-readonly": readOnly() ? "" : undefined,
    "data-required": required() ? "" : undefined,
  }));
}

// Visually hidden, still read: the live region's placement, written inline as the only style the family ships.
function hiddenStyle(): PartProps {
  return {
    position: "absolute",
    width: "1px",
    height: "1px",
    margin: "-1px",
    padding: "0",
    border: "0",
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    "white-space": "nowrap",
  };
}

export function TagsInputRoot(props: TagsInputRootProps) {
  function highlightMessage(value: string): string {
    return props.messages?.highlighted
      ? props.messages.highlighted(value)
      : isReadOnly()
        ? value
        : `${value}, press Backspace or Delete to remove`;
  }
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that updates the tags:
  // a handler that saves holds its change until the answer lands, and the tags and the input would be held with it.
  const notifyValue = action(function* (next: string[]): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const notifyInvalid = action(function* (refused: TagsInputInvalidDetails[]): Generator<unknown, void, any> {
    if (props.onValueInvalid && refused.length > 0) {
      const report = props.onValueInvalid;
      onFlush(() => {
        refused.forEach((entry) => report(entry));
      });
    }
  });
  const endEcho = action(function* (text: string): Generator<unknown, void, any> {
    // Tested through a local: narrowing `echo` itself would type the write below as `string` (rx-tsc).
    const shown = echo();
    if (shown === text) {
      setEcho(undefined);
    }
  });
  const writeText = action(function* (text: string): Generator<unknown, void, any> {
    setTyped(text);
    if (props.onInputValueChange && text !== inputText()) {
      const report = props.onInputValueChange;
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
  const announce = action(function* (text: string): Generator<unknown, void, any> {
    // The same message twice in a row is made a change, so it is read again.
    setAnnouncement(announcement() === text ? text + " " : text);
  });
  const commit = action(function* (next: string[]): Generator<unknown, void, any> {
    setUncontrolled(next);
    notifyValue(next);
  });
  // Adds `entries`; the input then shows the refused ones, then `rest` (what is still being typed).
  const add = action(function* (entries: string[], rest: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const plan = planEntries(entries, current(), {
      allowDuplicates: props.allowDuplicates ?? false,
      max: props.max,
      validate: props.validate,
    });
    if (plan.next.length !== current().length) {
      commit(plan.next);
    }
    notifyInvalid(plan.refused);
    const left = leftoverText(plan.refused, rest, delimiter());
    writeText(left);
    // Written to the element too: when the text left is what was there before the delimiter was typed, the
    // equation hasn't changed and wouldn't write it.
    setInputValue(input(), left);
  });
  const changeText = action(function* (text: string, composing: boolean): Generator<unknown, void, any> {
    setHighlighted(undefined);
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const parts = splitTyped(text, composing ? null : delimiter());
    if (parts.entries.length === 0 && parts.rest === text) {
      writeText(text);
    } else {
      add(parts.entries, parts.rest);
    }
  });
  const submit = action(function* (text: string): Generator<unknown, void, any> {
    setHighlighted(undefined);
    add([text], "");
  });
  const paste = action(function* (text: string): Generator<unknown, void, any> {
    setHighlighted(undefined);
    add(splitPasted(text, delimiter()), "");
  });
  const blurred = action(function* (text: string): Generator<unknown, void, any> {
    setHighlighted(undefined);
    if ((props.addOnBlur ?? false) && text.trim() !== "") {
      add([text], "");
    }
  });
  const highlight = action(function* (index: number | undefined): Generator<unknown, void, any> {
    setHighlighted(index);
    if (index !== undefined && index < current().length) {
      announce(highlightMessage(current()[index]));
    }
  });
  const removeAt = action(function* (
    index: number,
    then: "previous" | "next" | "none",
  ): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly() || index < 0 || index >= current().length) {
      return;
    }
    const removed = current()[index];
    const next = withoutIndex(current(), index);
    commit(next);
    const target: number | undefined =
      then === "previous"
        ? index > 0
          ? index - 1
          : next.length > 0
            ? 0
            : undefined
        : then === "next"
          ? index < next.length
            ? index
            : undefined
          : undefined;
    setHighlighted(target);
    const said = props.messages?.removed ? props.messages.removed(removed) : `${removed} removed`;
    announce(target !== undefined ? `${said}. ${highlightMessage(next[target])}` : said);
  });
  const clear = action(function* (): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    setHighlighted(undefined);
    if (current().length > 0) {
      commit([]);
      announce(props.messages?.cleared ?? "All tags removed");
    }
    writeText("");
    setInputValue(input(), "");
    focusElement(input());
  });
  const focusInput = action(function* (): Generator<unknown, void, any> {
    focusElement(input());
  });
  // The browser has emptied the input. Uncontrolled, the default tags are the value again, reported once if they
  // changed; controlled, the owner's value stands.
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = givenValue() ?? [...initialValue()];
    setHighlighted(undefined);
    if (givenValue() === undefined && !sameValue(next, uncontrolled())) {
      setUncontrolled(next);
      notifyValue(next);
    }
    writeText("");
    setInputValue(input(), "");
    if (f()) {
      f()!.reset(next);
    }
  });
  // The visible input is the one whose constraints count, inside a field too: see `required` on TagsInputInput.
  const writeInput = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    setInputSignal(next);
    if (f()) {
      f()!.setInput(next);
    }
  });
  const writeElement = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(next);
  });
  const f = useContext(field);
  // Seeded with a copy: a write to a list source replaces its contents in place, which would change the
  // consumer's array.
  const [uncontrolled, setUncontrolled] = createSignal<string[]>(
    untrack(() => [...(props.defaultValue ?? [])]),
  );
  const [typed, setTyped] = createSignal("");
  // What was typed into a controlled input, shown until `inputValue` has caught up with it (as Combobox).
  const [echo, setEcho] = createSignal<string | undefined>(undefined);
  const [highlighted, setHighlighted] = createSignal<number | undefined>(undefined);
  const [announcement, setAnnouncement] = createSignal("");
  const [input, setInputSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  // `value`, `disabled` and `readOnly` are often read from an answer that can fail (`value={saved}` with
  // `saved = await load()`): a failure there is the app's to show, in its `errored` region, not the root's.
  const safe: TagsInputRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    ["disabled", "readOnly"],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const givenReadOnly = createMemo(() => latest(() => safe.readOnly) ?? false);
  const current = createMemo(() => givenValue() ?? uncontrolled());
  // What a form reset puts back.
  const initialValue = createMemo(() => untrack(() => [...current()]));
  // Keyed by position: a tag holds no focus or state of its own, so its row may take the next value's place.
  const tagsNow = createMemo(() => indexed(current()));
  const tags = createProjection(() => tagsNow(), [], { key: "index" });
  const inputText = createMemo(() => echo() ?? props.inputValue ?? typed());
  // A highlight past the end (the value shrank from outside) is no highlight.
  const activeIndex = createMemo(() =>
    highlighted() !== undefined && highlighted()! < current().length ? highlighted()! : undefined,
  );
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => givenReadOnly());
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const delimiter = createMemo(() => (props.delimiter === undefined ? "," : props.delimiter));
  const hiddenName = createMemo(() => latest(() => props.name) ?? f()?.name);
  createInputValue(input, inputText);
  createFormReset(element, reset);
  // Disabled while it had focus (`disabled={pending? saved}`), the input takes focus back when it is enabled again.
  createFocusKeeper(input, isDisabled);
  const setInput = createRef(writeInput);
  const setElement = createRef(writeElement);
  const self = createFields(
    createMemo(() => ({
      value: current(),
      tags: tags,
      inputValue: inputText(),
      highlightedIndex: activeIndex(),
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      addOnPaste: latest(() => props.addOnPaste) ?? false,
      field: f(),
      setInput: setInput,
      changeText: changeText,
      submit: submit,
      paste: paste,
      blurred: blurred,
      highlight: highlight,
      removeAt: removeAt,
      clear: clear,
      focusInput: focusInput,
    })),
  );
  const value = createMemo(() => safe.value);
  const rest = omit(
    safe,
    "value",
    "defaultValue",
    "onValueChange",
    "inputValue",
    "onInputValueChange",
    "max",
    "allowDuplicates",
    "delimiter",
    "addOnBlur",
    "addOnPaste",
    "validate",
    "onValueInvalid",
    "disabled",
    "readOnly",
    "required",
    "name",
    "messages",
    "children",
  );
  const attrs = fieldStateAttributes(createMemo(() => f()?.state));
  const state = tagsInputState(self);
  const merged = createMemo(() =>
    latest(() => mergeProps({ ...attrs(), ...state(), ref: setElement }, rest)),
  );
  watch(
    () => [current()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <TagsInputProvider value={self}>
      <>
        <div {...merged()}>
          {safe.children}
          <div role="status" aria-live="polite" aria-atomic="true" style={hiddenStyle()}>
            {announcement()}
          </div>
        </div>
        <Show when={hiddenName() !== undefined}>
          <For each={current()}>
            {(entry) => <input type="hidden" name={hiddenName()} value={entry} disabled={isDisabled()} />}
          </For>
        </Show>
      </>
    </TagsInputProvider>
  );
}

// The box that holds the tags and the input. A press on the box itself (not on a tag or the input) puts the caret
// in the input.
export function tagsInputControl(c: Accessor<TagsInputContext>): Accessor<PartProps> {
  const mouseDown = action(function* (
    event: MouseEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.defaultPrevented || event.button !== 0 || event.target !== event.currentTarget) {
      return;
    }
    event.preventDefault();
    c().focusInput();
  });
  const state = tagsInputState(c);
  return createMemo<PartProps>(() => ({ ...state(), onMouseDown: mouseDown }));
}

export function TagsInputControl(props: DivProps) {
  const c = useContext(tagsInput);
  const own = tagsInputControl(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// What a tag's parts read: its position, its value and whether it is highlighted.
export type TagsInputTagContext = { index: number; value: string; highlighted: boolean };

export const tagsInputTagState = createContext<Accessor<TagsInputTagContext>>();

// One tag. A press on it highlights it and keeps the caret in the input.
export function tagsInputTag(c: Accessor<TagsInputContext>, index: Accessor<number>): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    // A press on its remove button is the button's.
    if (event.defaultPrevented || event.button !== 0 || c().disabled) {
      return;
    }
    event.preventDefault();
    c().highlight(index());
    c().focusInput();
  });
  const highlighted = createMemo(() => c().highlightedIndex === index());
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  return createMemo<PartProps>(() => ({
    "data-highlighted": highlighted() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    "data-readonly": readOnly() ? "" : undefined,
    onMouseDown: mouseDown,
  }));
}

export type TagsInputTagProps = {
  // The tag's position in the value: `tag.index` for each `tag` of the context's `tags`.
  index: number;
} & DivProps;

export function TagsInputTag(props: TagsInputTagProps) {
  const c = useContext(tagsInput);
  const tagValue = createMemo(() => c().value[props.index] ?? "");
  const isHighlighted = createMemo(() => c().highlightedIndex === props.index);
  const own = tagsInputTag(
    c,
    createMemo(() => props.index),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["index"])));
  return (
    <TagsInputTagStateProvider
      value={createMemo(() => ({ index: props.index, value: tagValue(), highlighted: isHighlighted() }))}
    >
      <div {...merged()}>{props.children}</div>
    </TagsInputTagStateProvider>
  );
}

// The tag's text: its value, unless given children.
export function TagsInputTagText(props: SpanProps) {
  const children = createMemo(() => props.children);
  const t = useContext(tagsInputTagState);
  const merged = createMemo(() =>
    latest(() => mergeProps({ "data-highlighted": t().highlighted ? "" : undefined }, props)),
  );
  return (
    <span {...merged()}>
      <Show when={isEmptyView(children())} fallback={<>{children()}</>}>
        {t().value}
      </Show>
    </span>
  );
}

// Removes its tag. Named "Remove <value>" unless given an `aria-label`. Not in the tab order (Backspace and
// Delete remove a highlighted tag), and a press on it doesn't take focus from the input.
export function tagsInputTagRemove(
  c: Accessor<TagsInputContext>,
  index: Accessor<number>,
  value: Accessor<string>,
): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const press = action(function* (): Generator<unknown, void, any> {
    c().removeAt(index(), "none");
    c().focusInput();
  });
  const inert = createMemo(() => c().disabled || c().readOnly);
  return createMemo<PartProps>(() => ({
    type: "button",
    tabindex: "-1",
    "aria-label": `Remove ${value()}`,
    disabled: inert() ? true : undefined,
    onMouseDown: mouseDown,
    onClick: press,
  }));
}

export function TagsInputTagRemove(props: ButtonProps) {
  const c = useContext(tagsInput);
  const t = useContext(tagsInputTagState);
  const own = tagsInputTagRemove(
    c,
    createMemo(() => t().index),
    createMemo(() => t().value),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// Spread on an <input>. There is no `value` among these props: the root writes the input's text itself, to the
// element the `ref` registers, and only when the text changes (createInputValue in ../internal/impl/listbox.ts).
export function tagsInputInput(c: Accessor<TagsInputContext>): Accessor<PartProps> {
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().changeText(event.currentTarget.value, event.isComposing);
  });
  // The composition's text is checked for the delimiter once it is final.
  const compositionEnd = action(function* (
    event: CompositionEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().changeText(event.currentTarget.value, false);
  });
  const paste = action(function* (
    event: ClipboardEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    if (!c().addOnPaste || c().disabled || c().readOnly) {
      return;
    }
    event.preventDefault();
    c().paste(textWithPaste(event.currentTarget, pastedText(event)));
  });
  const blur = action(function* (
    event: FocusEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().blurred(event.currentTarget.value);
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    // keyCode 229: WebKit has sent the Enter that confirms a composition after `compositionend`.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const active = c().highlightedIndex;
    const count = c().value.length;
    if (event.key === "Enter") {
      // Empty, Enter is the form's.
      if (event.currentTarget.value.trim() !== "" && !c().readOnly) {
        event.preventDefault();
        c().submit(event.currentTarget.value);
      }
    } else {
      if (event.key === "Backspace" || event.key === "Delete") {
        if (active !== undefined) {
          event.preventDefault();
          c().removeAt(active, event.key === "Backspace" ? "previous" : "next");
        } else {
          if (event.key === "Backspace" && count > 0 && caretAtStart(event.currentTarget)) {
            event.preventDefault();
            c().highlight(count - 1);
          }
        }
      } else {
        if (event.key === "ArrowLeft") {
          if (active !== undefined) {
            event.preventDefault();
            c().highlight(active > 0 ? active - 1 : 0);
          } else {
            if (count > 0 && caretAtStart(event.currentTarget)) {
              event.preventDefault();
              c().highlight(count - 1);
            }
          }
        } else {
          if (event.key === "ArrowRight") {
            if (active !== undefined) {
              event.preventDefault();
              c().highlight(active < count - 1 ? active + 1 : undefined);
            }
          } else {
            if (event.key === "Home") {
              if (active !== undefined) {
                event.preventDefault();
                c().highlight(0);
              }
            } else {
              if (event.key === "End" || event.key === "Escape") {
                if (active !== undefined) {
                  event.preventDefault();
                  c().highlight(undefined);
                }
              }
            }
          }
        }
      }
    }
  });
  const base = fieldControlProps(createMemo(() => c().field));
  const state = tagsInputState(c);
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  const required = createMemo(() => c().required);
  // `required` means at least one tag, so the input itself is natively `required` only while there is none: the
  // constraint is then on the control the user can fill, and Enter still submits the form. (A hidden mirror input
  // would be a second text field, and a form with two and no submit button gets no implicit submission.) Text
  // typed but not yet added counts as filled: the form submits without it.
  const empty = createMemo(() => c().value.length === 0);
  const setInput = createMemo(() => c().setInput);
  const own = createMemo(() => ({
    ...state(),
    type: "text",
    autocomplete: "off",
    "aria-required": required() ? "true" : undefined,
    required: required() && empty() ? true : undefined,
    disabled: disabled() ? true : undefined,
    readonly: readOnly() ? true : undefined,
    ref: setInput(),
    onInput: input,
    onCompositionEnd: compositionEnd,
    onPaste: paste,
    onBlur: blur,
    onKeyDown: keyDown,
  }));
  return createMemo<PartProps>(() => mergeProps(base(), own()));
}

export function TagsInputInput(props: Omit<InputProps, "value" | "type">) {
  const c = useContext(tagsInput);
  const own = tagsInputInput(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

// Removes every tag and the typed text, and puts the caret back in the input.
export function tagsInputClear(c: Accessor<TagsInputContext>): Accessor<PartProps> {
  const mouseDown = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
  });
  const press = action(function* (): Generator<unknown, void, any> {
    c().clear();
  });
  const state = tagsInputState(c);
  const inert = createMemo(() => c().disabled || c().readOnly);
  return createMemo<PartProps>(() => ({
    ...state(),
    type: "button",
    tabindex: "-1",
    disabled: inert() ? true : undefined,
    onMouseDown: mouseDown,
    onClick: press,
  }));
}

// Rendered only while there is something to clear, unless `keepMounted`.
export function TagsInputClear(props: { keepMounted?: boolean } & ButtonProps) {
  const c = useContext(tagsInput);
  const own = tagsInputClear(c);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["keepMounted"])));
  const shown = createMemo(
    () =>
      latest(() => (props.keepMounted === undefined ? false : props.keepMounted)) ||
      c().value.length > 0 ||
      c().inputValue !== "",
  );
  return (
    <Show when={shown()}>
      <button {...merged()}>{props.children}</button>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TagsInputProvider = tagsInput;
const TagsInputTagStateProvider = tagsInputTagState;
