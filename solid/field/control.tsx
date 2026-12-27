// Generated from src/field/control.rx: change that.

// A text input as a field's control: what FieldControl and Input share. Apart from field.rx, so that an Input on a page
// without fields doesn't load them.
import { action, createMemo, createSignal, onFlush, untrack, type Accessor } from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import { createFormReset, setInputValue } from "../../src/internal/impl/field.ts";
import { fieldInputProps, type FieldContext } from "./context.tsx";
import { type InputProps, type PartProps } from "../types.tsx";

export type FieldControlProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
} & Omit<InputProps, "value">;

// The behaviour of an <input> or a <textarea>, inside a field or not: value (controlled or not), reported to the field, which also
// validates the input's native constraints. The first value is the input's `defaultValue` (its `value` attribute),
// which is what a form reset puts back.
export function fieldControl(
  f: Accessor<FieldContext | undefined>,
  controlled: Accessor<string | undefined>,
  initial: string,
  onValueChange: Accessor<((value: string) => void) | undefined>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement | HTMLTextAreaElement },
  ): Generator<unknown, void, any> {
    const next = event.currentTarget.value;
    setUncontrolled(next);
    // In its own instant: an owner whose handler feeds a request must not hold the field's own state with it.
    const report = onValueChange();
    if (report) {
      onFlush(() => {
        report(next);
      });
    }
  });
  // The browser has put the input back to its `defaultValue`. Uncontrolled, that is the new value, reported once
  // if it changed; controlled, the owner's value is written back over it.
  const reset = action(function* (): Generator<unknown, void, any> {
    if (controlled() === undefined) {
      if (initial !== uncontrolled()) {
        setUncontrolled(initial);
        const report = onValueChange();
        if (report) {
          onFlush(() => {
            report(initial);
          });
        }
      }
    } else {
      setInputValue(element(), controlled()!);
    }
    if (f()) {
      f()!.reset(controlled() ?? initial);
    }
  });
  const writeElement = action(function* (
    input: HTMLInputElement | HTMLTextAreaElement,
  ): Generator<unknown, void, any> {
    setElement(input);
    if (f()) {
      f()!.setInput(input);
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal(initial);
  const [element, setElement] = createSignal<HTMLInputElement | HTMLTextAreaElement | undefined>(undefined);
  const current = createMemo(() => controlled() ?? uncontrolled());
  const firstValue = createMemo(() => untrack(() => current()));
  const isDisabled = createMemo(() => disabled() || (f()?.disabled ?? false));
  createFormReset(element, reset);
  const setInput = createRef(writeElement);
  const base = fieldInputProps(f);
  const own = createMemo(() => ({
    name: f()?.name,
    value: current(),
    defaultValue: firstValue(),
    disabled: isDisabled() ? true : undefined,
    onInput: input,
    ref: setInput,
  }));
  watch(
    () => [current()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return createMemo<PartProps>(() => mergeProps(base(), own()));
}
