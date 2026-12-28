// Generated from src/token-input/token-input.rx: change that.

// A text with tokens in it: people who are mentioned, files that are attached. Each token is moved, deleted and copied
// as one. The browser does the editing (see ../internal/impl/token-input.ts).
//
// The value is text, with each token written as `[@Ada Lovelace](mention:ada)`: what a form sends, what is copied, and
// what `parseTokens` in ../internal/token-input.js reads. A hidden <textarea> holds it for the form and the field.
import { action, createMemo, createSignal, omit, onFlush, untrack, useContext } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import { createTokenInput } from "../../src/internal/impl/token-input.ts";
import { submitByKey, setInputValue } from "../../src/internal/impl/field.ts";
import { createInputValue } from "../../src/internal/impl/listbox.ts";
import { field, fieldControlProps } from "../field/context.tsx";
import { fieldControl } from "../field/control.tsx";
import { type DivProps } from "../types.tsx";

export type TokenInputProps = {
  // The text, with its tokens written as `[@label](type:value)`.
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // Shown while it is empty: with `[data-empty]::before { content: attr(aria-placeholder) }`.
  placeholder?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  // Which keys submit its form, as on Textarea.
  submitShortcut?: "enter" | "mod+enter";
} & Omit<DivProps, "children">;

export function TokenInput(props: TokenInputProps) {
  // As in Input: the app's handler runs in a change of its own.
  const report = action(function* (next: string): Generator<unknown, void, any> {
    if (onValueChange()) {
      const handler = onValueChange();
      onFlush(() => {
        handler!(next);
      });
    }
  });
  const change = action(function* (next: string): Generator<unknown, void, any> {
    // What shows is what is sent, also when the owner doesn't take it, as in a native input.
    setInputValue(hidden(), next);
    control().onInput({ currentTarget: { value: next } });
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    submitByKey(event, props.submitShortcut, hidden());
  });
  const writeElement = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(next);
  });
  const writeHidden = action(function* (next: HTMLTextAreaElement): Generator<unknown, void, any> {
    setHiddenSignal(next);
  });
  const f = useContext(field);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [hidden, setHiddenSignal] = createSignal<HTMLTextAreaElement | undefined>(undefined);
  const onValueChange = createMemo(() => props.onValueChange);
  const required = createMemo(() => props.required);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
    "name",
    "required",
    "disabled",
    "readOnly",
    "submitShortcut",
  );
  // The hidden control has the value, its field, its form and the form's reset, as every Textarea.
  const control = fieldControl(
    f,
    createMemo(() => props.value),
    untrack(() => props.defaultValue ?? ""),
    () => report,
    createMemo(() => props.disabled === true),
  );
  const text = createMemo(() => control().value ?? "");
  const isDisabled = createMemo(() => control().disabled === true);
  const isReadOnly = createMemo(() => latest(() => props.readOnly) ?? false);
  createTokenInput(element, text, change);
  createInputValue(hidden, text);
  const setElement = createRef(writeElement);
  const setHidden = createRef(writeHidden);
  const base = fieldControlProps(f);
  const labelId = createMemo(() => f()?.labelId);
  const own = createMemo(() => ({
    role: "textbox",
    "aria-multiline": "true",
    "aria-labelledby": labelId(),
    "aria-placeholder": latest(() => props.placeholder),
    "aria-required": latest(() => required()) ? "true" : undefined,
    "aria-disabled": isDisabled() ? "true" : undefined,
    "aria-readonly": isReadOnly() ? "true" : undefined,
    contenteditable: isDisabled() || isReadOnly() ? "false" : "plaintext-only",
    tabindex: isDisabled() ? undefined : "0",
    "data-empty": text() === "" ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    "data-readonly": isReadOnly() ? "" : undefined,
    style: { "white-space": "pre-wrap", "overflow-wrap": "break-word" },
    ref: setElement,
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() =>
    mergeProps(
      mergeProps(base(), own()),
      latest(() => rest),
    ),
  );
  // Its id and descriptions are the visible element's.
  const stored = createMemo(() =>
    mergeProps(
      {
        hidden: true,
        "aria-hidden": "true",
        tabindex: "-1",
        name: control().name,
        defaultValue: control().defaultValue,
        disabled: control().disabled,
        readonly: isReadOnly() ? true : undefined,
        ref: control().ref,
      },
      { name: props.name, required: required(), ref: setHidden },
    ),
  );
  return (
    <>
      <div {...merged()} />
      <textarea {...stored()} />
    </>
  );
}
