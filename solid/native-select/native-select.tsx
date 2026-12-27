// Generated from src/native-select/native-select.rx: change that.

import {
  action,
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
import { mergeProps, createRef, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import { createFormReset } from "../../src/internal/impl/field.ts";
import { createSelectValue } from "../../src/internal/impl/select-value.ts";
import { field, fieldInputProps, type FieldContext } from "../field/context.tsx";
import { type PartProps, type SelectElementProps } from "../types.tsx";

export type NativeSelectProps = {
  value?: string;
  // Without it, the option the browser selects: the first, or one with `selected`.
  defaultValue?: string;
  onValueChange?: (value: string) => void;
} & Omit<SelectElementProps, "value" | "multiple">;

// A native <select>, for the app's own <option>s. Inside a FieldRoot it is the field's control: labelled and
// described by the field's parts, disabled with it, and validated by it. The list, its keyboard and its typeahead
// are the browser's.
//
// What a <select> doesn't do is hold a value whose option isn't there: createSelectValue keeps it while options
// arrive or change. For several values, or options the browser can't show, there are Listbox and Select.
export function nativeSelect(
  f: Accessor<FieldContext | undefined>,
  controlled: Accessor<string | undefined>,
  initial: string | undefined,
  onValueChange: Accessor<((value: string) => void) | undefined>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  // The app's handler runs in a change of its own, as in Input.
  const report = action(function* (next: string): Generator<unknown, void, any> {
    const handler = onValueChange();
    if (handler) {
      onFlush(() => {
        handler(next);
      });
    }
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLSelectElement },
  ): Generator<unknown, void, any> {
    const next = event.currentTarget.value;
    setUncontrolled(next);
    report(next);
  });
  // The browser has selected the options it calls default. Uncontrolled, `defaultValue` goes over that, or the
  // browser's choice stands; controlled, the owner's value is selected again.
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = controlled() ?? initial ?? element()?.value;
    if (controlled() === undefined && next !== undefined && next !== known()) {
      setUncontrolled(next);
      report(next);
    }
    setRevision((old) => old + 1);
    if (f()) {
      f()!.reset(next);
    }
  });
  const writeElement = action(function* (select: HTMLSelectElement): Generator<unknown, void, any> {
    setElementSignal(select);
    if (f()) {
      f()!.setInput(select);
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(initial);
  const [element, setElementSignal] = createSignal<HTMLSelectElement | undefined>(undefined);
  const [revision, setRevision] = createSignal(0);
  const current = createMemo(() => controlled() ?? uncontrolled());
  const isDisabled = createMemo(() => disabled() || (f()?.disabled ?? false));
  const shown = createSelectValue(element, current, revision);
  const known = createMemo(() => current() ?? shown());
  createFormReset(element, reset);
  const setElement = createRef(writeElement);
  const base = fieldInputProps(f);
  const own = createMemo(() => ({
    name: f()?.name,
    disabled: isDisabled() ? true : undefined,
    onChange: change,
    ref: setElement,
  }));
  watch(
    () => [known()] as const,
    ([$0]) => {
      if (f() && $0 !== undefined) {
        f()!.setValue($0);
      }
    },
  );
  return createMemo<PartProps>(() => mergeProps(base(), own()));
}

export function NativeSelect(props: NativeSelectProps) {
  const f = useContext(field);
  // `value` and `disabled` are often read from an answer that can fail: that is the app's to show, not the select's.
  const safe: NativeSelectProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    ["disabled"],
  );
  const value = createMemo(() => safe.value);
  const defaultValue = createMemo(() => safe.defaultValue);
  const onValueChange = createMemo(() => safe.onValueChange);
  const disabled = createMemo(() => safe.disabled);
  const rest = omit(safe, "value", "defaultValue", "onValueChange", "disabled", "children");
  const own = nativeSelect(
    f,
    value,
    untrack(() => defaultValue()),
    onValueChange,
    createMemo(() => latest(() => disabled()) === true),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <select {...merged()}>{safe.children}</select>;
}
