// Generated from src/checkbox/checkbox.rx: change that.

// A checkbox on the native <input type="checkbox">, which can be styled whole with `appearance: none`. The browser
// provides the checked state, Space, label association, form submission, `required` validation and the style hooks
// `:checked`, `:indeterminate`, `:disabled`, `:focus-visible` and `:user-invalid`. This family adds a controlled
// value, `readOnly`, `indeterminate` (a property with no attribute), the checkbox group, and the Field wiring.
//
// An <input> can't have children, so CheckboxRoot renders its children right after the box: CheckboxIndicator, or
// any element of the consumer's, is the box's next sibling and is styled from it (`input:checked + span`), or the
// box draws its own mark (`input:checked::before`).
import {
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
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFormReset } from "../../src/internal/impl/field.ts";
import { createCheckedInput } from "../../src/internal/impl/checked-input.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { field, fieldInputProps } from "../field/context.tsx";
import { checkboxGroup } from "../checkbox-group/context.tsx";
import { type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

// For a custom indicator that renders differently per state (CheckboxRoot provides it to its children).
export type CheckboxContext = {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

export const checkbox = createContext<Accessor<CheckboxContext>>();

export type CheckboxRootProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  // Neither checked nor unchecked: a parent box whose children are mixed. A press clears it and toggles the box,
  // as the browser does; a controlled `indeterminate` that stays true is set again.
  indeterminate?: boolean;
  disabled?: boolean;
  // Focusable and announced, but a press doesn't change it (`readonly` has no effect on a native checkbox).
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot), the box submits `value` (default "on") with its form while checked.
  name?: string;
  // Inside a CheckboxGroup, also the value the group's list holds while the box is checked.
  value?: string;
  // Inside a CheckboxGroup with `allValues`: the box that checks or clears them all, mixed while some are checked.
  parent?: boolean;
  // Rendered after the box, as its siblings: a CheckboxIndicator or the consumer's own.
  children?: JSX.Element;
} & Omit<
  InputProps,
  | "value"
  | "name"
  | "disabled"
  | "checked"
  | "defaultChecked"
  | "readOnly"
  | "readonly"
  | "required"
  | "type"
  | "children"
>;

export function CheckboxRoot(props: CheckboxRootProps) {
  // What only one equation reads is a function, not an equation: a box in every row of a table adds up.
  function groupValue(): string[] {
    return group()?.value ?? [];
  }
  function groupAll(): string[] {
    return group()?.allValues ?? [];
  }
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates this box: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the box would be held with it, showing the browser's toggle whatever the owner decided.
  const notify = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onCheckedChange) {
      const report = props.onCheckedChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  // The browser has already toggled the box: report that, and let the state decide what it shows. The box is set
  // back to the state once the owner's change has run too (createCheckedInput).
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    const next = event.currentTarget.checked;
    if (isParent() && group()) {
      group()!.pressParent();
    } else {
      if (inGroup() && group()) {
        group()!.setChecked(props.value ?? "", next);
      } else {
        setUncontrolled(next);
      }
    }
    notify(next);
  });
  // The browser has put the box back to `defaultChecked`. Uncontrolled, that is the new state, reported once if it
  // changed; controlled, the owner's state is written back over it.
  const reset = action(function* (): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    const next = givenChecked() ?? initialChecked();
    if (givenChecked() === undefined && next !== uncontrolled()) {
      setUncontrolled(next);
      notify(next);
    }
    if (fieldOf()) {
      fieldOf()!.reset(next);
    }
  });
  // Cancelling the click is what keeps a native box unchanged: the browser restores it and fires no change.
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (isReadOnly()) {
      event.preventDefault();
    }
  });
  const writeElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElementSignal(input);
    if (fieldOf()) {
      fieldOf()!.setInput(input);
    }
  });
  const f = useContext(field);
  const group = useContext(checkboxGroup);
  const [uncontrolled, setUncontrolled] = createSignal(untrack(() => props.defaultChecked ?? false));
  // Counts form resets, so the box is set back to the state after one (createCheckedInput).
  const [revision, setRevision] = createSignal(0);
  const [element, setElementSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const isParent = createMemo(() => group() !== undefined && (latest(() => props.parent) ?? false));
  // A member of a group: a box with a value inside one. The group, not the box, is then the field's control.
  const inGroup = createMemo(
    () => group() !== undefined && !isParent() && latest(() => props.value) !== undefined,
  );
  // `checked`, `indeterminate` and `disabled` are often read from an answer that can fail (`checked={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the box's.
  const safe: CheckboxRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["checked", "indeterminate", "disabled"],
    ["indeterminate", "disabled"],
  );
  const givenChecked = createMemo(() => safe.checked);
  const isChecked = createMemo(() =>
    isParent()
      ? groupAll().length > 0 && groupValue().length === groupAll().length
      : inGroup()
        ? (group()?.isChecked(latest(() => props.value) ?? "") ?? false)
        : (givenChecked() ?? uncontrolled()),
  );
  // Plain values first, so a box's own objects (`self`, `own`) are rebuilt only when something about it changed.
  const isIndeterminate = createMemo(() =>
    isParent()
      ? groupValue().length > 0 && groupValue().length < groupAll().length
      : (latest(() => safe.indeterminate) ?? false),
  );
  const isDisabled = createMemo(
    () => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false) || (group()?.disabled ?? false),
  );
  const isReadOnly = createMemo(() => latest(() => props.readOnly) ?? false);
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const self = createMemo(() => ({
    checked: isChecked(),
    indeterminate: isIndeterminate(),
    disabled: isDisabled(),
    readOnly: isReadOnly(),
    required: isRequired(),
  }));
  const fieldOf = createMemo(() => (group() === undefined ? f() : undefined));
  const inputName = createMemo(() => (isParent() ? undefined : (latest(() => props.name) ?? f()?.name)));
  // The box's `defaultChecked`: what a form reset puts back, which for an uncontrolled box is its default.
  const initialChecked = createMemo(() => untrack(() => isChecked()));
  createCheckedInput(
    element,
    isChecked,
    isIndeterminate,
    createMemo(() => revision() + (group()?.revision ?? 0)),
  );
  // Inside a group, the group answers a reset for all its boxes.
  createFormReset(
    createMemo(() => (group() === undefined ? element() : undefined)),
    reset,
  );
  // Disabled while it had focus (`disabled={pending? setting}`), it takes focus back when re-enabled.
  createFocusKeeper(element, isDisabled);
  const setElement = createRef(writeElement);
  const inField = fieldInputProps(fieldOf);
  const own = createMemo(() =>
    mergeProps(inField(), {
      type: "checkbox",
      name: inputName(),
      value: latest(() => safe.value),
      defaultChecked: initialChecked(),
      disabled: isDisabled() ? true : undefined,
      required: isRequired() ? true : undefined,
      "aria-readonly": isReadOnly() ? "true" : undefined,
      "data-readonly": isReadOnly() ? "" : undefined,
      "data-parent": isParent() ? "" : undefined,
      ref: setElement,
      onChange: change,
      onClick: click,
    }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "checked",
        "defaultChecked",
        "onCheckedChange",
        "indeterminate",
        "disabled",
        "readOnly",
        "required",
        "name",
        "value",
        "parent",
      ]),
    ),
  );
  watch(
    () => [isChecked()] as const,
    ([$0]) => {
      if (fieldOf()) {
        fieldOf()!.setValue($0);
      }
    },
  );
  return (
    <CheckboxProvider value={self}>
      <>
        <input {...merged()} />
        {safe.children}
      </>
    </CheckboxProvider>
  );
}

// A mark beside the box, always in the document: place it in CheckboxRoot, where it is the box's next sibling,
// and show it with `input:checked + *` and `input:indeterminate + *`. Hidden from assistive technology, which
// hears the box's own state.
export function CheckboxIndicator(props: SpanProps) {
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true" }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const CheckboxProvider = checkbox;
