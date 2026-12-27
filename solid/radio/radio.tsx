// Generated from src/radio/radio.rx: change that.

// Radios on the native <input type="radio">, styleable whole with `appearance: none`. Radios that share a `name`
// are one Tab stop (the checked radio, else the first), and the browser moves between them and checks them with
// the arrow keys, skipping disabled ones; it also provides Space, label association, form submission, `required`
// validation and the style hooks `:checked`, `:disabled`, `:focus-visible` and `:user-invalid`. This family adds
// the group's role and labelling, a controlled value, a shared name when none is given, `readOnly`, and the Field
// wiring.
//
// An <input> can't have children, so RadioRoot renders its children right after the radio: RadioIndicator is the
// radio's next sibling, styled from it (`input:checked + span`), or the radio draws its own mark (`::before`).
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
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFormReset } from "../../src/internal/impl/field.ts";
import { createCheckedInput } from "../../src/internal/impl/checked-input.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import { field, fieldGroupProps } from "../field/context.tsx";
import { type DivProps, type InputProps, type SpanProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type RadioGroupContext = {
  value: string | undefined;
  // The radios' shared name: the group's, else its FieldRoot's, else a generated one. Sharing it is what makes the
  // browser treat them as one group.
  name: string;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  // The value the group started with: a radio holding it is `defaultChecked`, what a form reset restores.
  initialValue: string | undefined;
  // Counts form resets, so every radio is set back to the state after one (createCheckedInput).
  revision: number;
  select: (value: string) => void;
  setInput: (element: HTMLInputElement) => void;
};

export const radioGroup = createContext<Accessor<RadioGroupContext>>();

export type RadioGroupProps = {
  value?: string;
  defaultValue?: string;
  // Called with the new value. Not called when a form reset clears a group that has no default.
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  // The radios are focusable and the arrow keys move between them, but nothing is checked.
  readOnly?: boolean;
  required?: boolean;
  // The radios' name: they submit the checked value under it with their form. Without one (and outside a named
  // FieldRoot) a generated name groups them, and a form they are in submits the value under that name.
  name?: string;
} & DivProps;

// A set of radios of which one is checked. Inside a FieldRoot it is the field's control.
export function RadioGroup(props: RadioGroupProps) {
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates the group: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the radios would be held with it, showing the browser's choice whatever the owner decided.
  const notify = action(function* (value: string): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(value);
      });
    }
  });
  // The browser has already checked the radio: report that, and let the state decide what is checked. The radios
  // are set back to the state once the owner's change has run too (createCheckedInput).
  const select = action(function* (value: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly() || value === current()) {
      return;
    }
    setUncontrolled(value);
    notify(value);
  });
  // The browser has put every radio back to `defaultChecked`. Uncontrolled, the default is the new value, reported
  // once if it changed; controlled, the owner's value is written back over it.
  const reset = action(function* (): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    const next = givenValue() ?? initialValue();
    if (givenValue() === undefined && next !== uncontrolled()) {
      setUncontrolled(next);
      if (next !== undefined) {
        notify(next);
      }
    }
    if (f()) {
      f()!.reset(next);
    }
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setAnyRadio(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(untrack(() => props.defaultValue));
  const [revision, setRevision] = createSignal(0);
  // A radio of the group, for the form it is in: the group answers a reset for all its radios.
  const [anyRadio, setAnyRadio] = createSignal<HTMLInputElement | undefined>(undefined);
  // `value` and `disabled` are often read from an answer that can fail (`value={saved}` with
  // `saved = await load()`): a failure there is the app's to show, in its `errored` region, not the group's.
  const safe: RadioGroupProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    ["disabled"],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const current = createMemo(() => givenValue() ?? uncontrolled());
  // The value a form reset puts back: each radio's `defaultChecked` is whether it holds this one.
  const initialValue = createMemo(() => untrack(() => current()));
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => latest(() => props.readOnly) ?? false);
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const generatedName = createId("radio-group");
  const groupName = createMemo(() => latest(() => props.name) ?? f()?.name ?? generatedName);
  createFormReset(anyRadio, reset);
  const shared = createFields(
    createMemo(() => ({
      value: current(),
      name: groupName(),
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      initialValue: initialValue(),
      revision: revision(),
      select: select,
      setInput: setInput,
    })),
  );
  const value = createMemo(() => safe.value);
  const inField = fieldGroupProps(f);
  const own = createMemo(() =>
    mergeProps(inField(), {
      role: "radiogroup",
      "aria-disabled": isDisabled() ? "true" : undefined,
      "aria-readonly": isReadOnly() ? "true" : undefined,
      "aria-required": isRequired() ? "true" : undefined,
      "data-disabled": isDisabled() ? "" : undefined,
      "data-readonly": isReadOnly() ? "" : undefined,
    }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "disabled",
        "readOnly",
        "required",
        "name",
      ]),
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
    <RadioGroupProvider value={shared}>
      <div {...merged()}>{safe.children}</div>
    </RadioGroupProvider>
  );
}

// For a custom indicator that renders differently per state (RadioRoot provides it to its children).
export type RadioContext = {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

export const radio = createContext<Accessor<RadioContext>>();

export type RadioRootProps = {
  value: string;
  disabled?: boolean;
  readOnly?: boolean;
  // Rendered after the radio, as its siblings: a RadioIndicator or the consumer's own.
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

export function RadioRoot(props: RadioRootProps) {
  const change = action(function* (): Generator<unknown, void, any> {
    g().select(props.value);
  });
  // Cancelling the click keeps the radios as they were: the browser restores them and fires no change. The arrow
  // keys dispatch a click too (in all three engines), so focus still moves through a read-only group.
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (isReadOnly()) {
      event.preventDefault();
    }
  });
  const writeElement = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElementSignal(input);
    g().setInput(input);
  });
  const g = useContext(radioGroup);
  const [element, setElementSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  // Plain values first, so its own objects (`self`, `own`) are rebuilt only when something about this radio changed,
  // not for every radio on every choice.
  const isChecked = createMemo(() => g().value === latest(() => props.value));
  const isDisabled = createMemo(() => g().disabled || (latest(() => props.disabled) ?? false));
  const isReadOnly = createMemo(() => g().readOnly || (latest(() => props.readOnly) ?? false));
  const isRequired = createMemo(() => g().required);
  const groupName = createMemo(() => g().name);
  const isDefault = createMemo(() => g().initialValue === latest(() => props.value));
  const self = createMemo(() => ({
    checked: isChecked(),
    disabled: isDisabled(),
    readOnly: isReadOnly(),
    required: isRequired(),
  }));
  createCheckedInput(
    element,
    isChecked,
    () => false,
    createMemo(() => g().revision),
  );
  // Disabled while it had focus (`disabled={pending? setting}`), it takes focus back when re-enabled.
  createFocusKeeper(element, isDisabled);
  const setElement = createRef(writeElement);
  const own = createMemo(() => ({
    type: "radio",
    name: groupName(),
    value: latest(() => props.value),
    defaultChecked: isDefault(),
    disabled: isDisabled() ? true : undefined,
    required: isRequired() ? true : undefined,
    "data-readonly": isReadOnly() ? "" : undefined,
    ref: setElement,
    onChange: change,
    onClick: click,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["value", "disabled", "readOnly"])),
  );
  return (
    <RadioProvider value={self}>
      <>
        <input {...merged()} />
        {props.children}
      </>
    </RadioProvider>
  );
}

// A mark beside the radio, always in the document: place it in RadioRoot, where it is the radio's next sibling,
// and show it with `input:checked + *`. Hidden from assistive technology.
export function RadioIndicator(props: SpanProps) {
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true" }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const RadioGroupProvider = radioGroup;
const RadioProvider = radio;
