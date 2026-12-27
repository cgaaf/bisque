// Generated from src/switch/switch.rx: change that.

// A switch: a native <input type="checkbox" role="switch">, styleable whole with `appearance: none`. The browser
// provides the on state, Space, label association, form submission, `required` validation and the style hooks
// `:checked`, `:disabled`, `:focus-visible` and `:user-invalid`, and exposes the checked state as the switch's.
// This family adds a controlled value, `readOnly` and the Field wiring.
//
// An <input> can't have children, so SwitchRoot renders its children right after the input: SwitchThumb is the
// input's next sibling, styled from it (`input:checked + span`), or the input draws its own thumb (`::before`).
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
import { type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

// For a custom thumb that renders differently per state (SwitchRoot provides it to its children).
export type SwitchContext = {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

// `switch` is a reserved word, so the family's context has a longer name.
export const switchContext = createContext<Accessor<SwitchContext>>();

export type SwitchRootProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  // Focusable and announced, but a press doesn't change it (`readonly` has no effect on a native checkbox).
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot), the switch submits `value` (default "on") with its form while on.
  name?: string;
  value?: string;
  // Rendered after the input, as its siblings: a SwitchThumb or the consumer's own.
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
  | "role"
  | "children"
>;

// An on/off control. Inside a FieldRoot it is the field's control.
export function SwitchRoot(props: SwitchRootProps) {
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates this switch: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the switch would be held with it, showing the browser's toggle whatever the owner decided.
  const notify = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onCheckedChange) {
      const report = props.onCheckedChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  // The browser has already toggled the input: report that, and let the state decide what it shows. The input is
  // set back to the state once the owner's change has run too (createCheckedInput).
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    const next = event.currentTarget.checked;
    setUncontrolled(next);
    notify(next);
  });
  // The browser has put the input back to `defaultChecked`. Uncontrolled, that is the new state, reported once if
  // it changed; controlled, the owner's state is written back over it.
  const reset = action(function* (): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    const next = givenChecked() ?? initialChecked();
    if (givenChecked() === undefined && next !== uncontrolled()) {
      setUncontrolled(next);
      notify(next);
    }
    if (f()) {
      f()!.reset(next);
    }
  });
  // Cancelling the click is what keeps a native checkbox unchanged: the browser restores it and fires no change.
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (isReadOnly()) {
      event.preventDefault();
    }
  });
  const writeElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElementSignal(input);
    if (f()) {
      f()!.setInput(input);
    }
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal(untrack(() => props.defaultChecked ?? false));
  // Counts form resets, so the input is set back to the state after one (createCheckedInput).
  const [revision, setRevision] = createSignal(0);
  const [element, setElementSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  // `checked` and `disabled` are often read from an answer that can fail (`checked={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the switch's.
  const safe: SwitchRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["checked", "disabled"],
    ["disabled"],
  );
  const givenChecked = createMemo(() => safe.checked);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const isChecked = createMemo(() => givenChecked() ?? uncontrolled());
  const isReadOnly = createMemo(() => latest(() => props.readOnly) ?? false);
  const self = createMemo(() => ({
    checked: isChecked(),
    disabled: givenDisabled() || (f()?.disabled ?? false),
    readOnly: isReadOnly(),
    required: latest(() => props.required) ?? false,
  }));
  // The input's `defaultChecked`: what a form reset puts back, which for an uncontrolled switch is its default.
  const initialChecked = createMemo(() => untrack(() => isChecked()));
  createCheckedInput(element, isChecked, () => false, revision);
  createFormReset(element, reset);
  // Disabled while it had focus (`disabled={pending? setting}`), it takes focus back when re-enabled.
  createFocusKeeper(
    element,
    createMemo(() => self().disabled),
  );
  const setElement = createRef(writeElement);
  const inField = fieldInputProps(f);
  const own = createMemo(() =>
    mergeProps(inField(), {
      type: "checkbox",
      role: "switch",
      name: latest(() => safe.name) ?? f()?.name,
      value: latest(() => safe.value),
      defaultChecked: initialChecked(),
      disabled: self().disabled ? true : undefined,
      required: self().required ? true : undefined,
      "aria-readonly": self().readOnly ? "true" : undefined,
      "data-readonly": self().readOnly ? "" : undefined,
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
        "disabled",
        "readOnly",
        "required",
        "name",
        "value",
      ]),
    ),
  );
  watch(
    () => [isChecked()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <SwitchContextProvider value={self}>
      <>
        <input {...merged()} />
        {safe.children}
      </>
    </SwitchContextProvider>
  );
}

// The moving part, always in the document: place it in SwitchRoot, where it is the input's next sibling, and
// style it with `input:checked + *`. Hidden from assistive technology.
export function SwitchThumb(props: SpanProps) {
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true" }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const SwitchContextProvider = switchContext;
