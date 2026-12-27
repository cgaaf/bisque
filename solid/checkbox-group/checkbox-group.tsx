// Generated from src/checkbox-group/checkbox-group.rx: change that.

import { action, createMemo, createSignal, latest, onFlush, untrack, useContext } from "solid-js";
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { createFormReset, sameValue } from "../../src/internal/impl/field.ts";
import { field, fieldGroupProps } from "../field/context.tsx";
import { type DivProps } from "../types.tsx";
import { checkboxGroup, type CheckboxGroupContext } from "./context.tsx";

export type CheckboxGroupProps = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  // Needed for a parent box.
  allValues?: string[];
  disabled?: boolean;
} & DivProps;

// A set of checkboxes sharing one value: the list of the checked boxes' values. Inside a FieldRoot it is the
// field's control.
export function CheckboxGroup(props: CheckboxGroupProps) {
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates the group: a
  // handler that saves holds its change until the answer lands, and the boxes would be held with it.
  const notify = action(function* (next: string[]): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const commit = action(function* (next: string[]): Generator<unknown, void, any> {
    setUncontrolled(next);
    notify(next);
  });
  const setChecked = action(function* (value: string, checked: boolean): Generator<unknown, void, any> {
    const next = checked
      ? isChecked(value)
        ? [...current()]
        : [...current(), value]
      : current().filter((other) => other !== value);
    commit(next);
    setSaved(next);
    setStatus("mixed");
  });
  // The browser has put every box back to `defaultChecked`. Uncontrolled, the default is the new value, reported
  // once if it changed; controlled, the owner's value is written back over the boxes.
  const reset = action(function* (): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    const next = givenValue() ?? [...initialValue()];
    setSaved([...next]);
    setStatus("mixed");
    if (givenValue() === undefined && !sameValue(next, current())) {
      setUncontrolled(next);
      notify(next);
    }
    if (f()) {
      f()!.reset(next);
    }
  });
  const writeElement = action(function* (div: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(div);
  });
  const pressParent = action(function* (): Generator<unknown, void, any> {
    if (saved().length === 0 || saved().length === all().length) {
      commit(current().length === all().length ? [] : [...all()]);
      return;
    }
    // Compared through a local: narrowing `status` itself would type the writes below (rx-tsc).
    const was = status();
    if (was === "mixed") {
      commit([...all()]);
      setStatus("on");
    } else {
      if (was === "on") {
        commit([]);
        setStatus("off");
      } else {
        commit([...saved()]);
        setStatus("mixed");
      }
    }
  });
  const f = useContext(field);
  const initial = createMemo(() => untrack(() => [...(props.defaultValue ?? [])]));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  // `value` and `disabled` are often read from an answer that can fail (`value={saved}` with
  // `saved = await load()`): a failure there is the app's to show, in its `errored` region, not the group's.
  const safe: CheckboxGroupProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    ["disabled"],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const current = createMemo(() => givenValue() ?? uncontrolled() ?? initial());
  const isChecked = createKeyTest(current);
  // The selection the parent box returns to after all and none, and where it is in that cycle.
  const [saved, setSaved] = createSignal<string[]>(
    untrack(() => [...(givenValue() ?? props.defaultValue ?? [])]),
  );
  const [status, setStatus] = createSignal<"mixed" | "on" | "off">("mixed");
  const [revision, setRevision] = createSignal(0);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  // What a form reset puts back. Each box's `defaultChecked` is whether this list holds its value.
  const initialValue = createMemo(() => untrack(() => [...current()]));
  const all = createMemo(() => latest(() => props.allValues) ?? []);
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  // The group answers a reset for all its boxes, so it is reported once.
  createFormReset(element, reset);
  const setElement = createRef(writeElement);
  const shared = createFields(
    createMemo(() => ({
      value: current(),
      isChecked: isChecked,
      allValues: all(),
      disabled: isDisabled(),
      revision: revision(),
      setChecked: setChecked,
      pressParent: pressParent,
    })),
  );
  const value = createMemo(() => safe.value);
  const group = fieldGroupProps(f);
  const own = createMemo(() =>
    mergeProps(group(), { role: "group", "data-disabled": isDisabled() ? "" : undefined, ref: setElement }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, ["value", "defaultValue", "onValueChange", "allValues", "disabled"]),
    ),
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
    <CheckboxGroupProvider value={shared}>
      <div {...merged()}>{safe.children}</div>
    </CheckboxGroupProvider>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const CheckboxGroupProvider = checkboxGroup;
