// Generated from src/field/context.rx: change that.

// What a control needs of the field it may sit in: the context and the props it gives. Apart from field.rx, so that a
// checkbox on a page without fields doesn't load the field's own parts, validation and form.
import { action, createContext, createMemo, type Accessor } from "solid-js";
import { type PartProps } from "../types.tsx";

// A field's validity as of its last validation (src/internal/impl/field.ts): flags as in the DOM's ValidityState,
// `valid` null until first validated, and the messages to show.
export type FieldValidityData = import("../../src/internal/impl/field.ts").FieldValidity;

// The native control whose constraints count: an <input>, a <textarea> or a <select>.
export type NativeControl = import("../../src/internal/impl/field.ts").NativeControl;

// The state every part of a field carries as `data-*` attributes, and a control inside it too.
export type FieldState = {
  disabled: boolean;
  // Focused and then left at least once.
  touched: boolean;
  // The value differs from the one the control first reported.
  dirty: boolean;
  // null until validated, and while disabled.
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};

// Read optionally (`use field` is undefined outside a FieldRoot). A control takes part in a field with
// `fieldControlProps(f)` on its focusable element (or `fieldGroupProps(f)` on a group) and three calls:
//   - `setValue(v)` from an effect on its value: the first call is the initial value, later ones are changes;
//   - `setInput(el)` as the `ref` of the native input whose constraints count: the control itself where it is a
//     native input (Input, Checkbox, Switch, a radio of a RadioGroup), else a hidden input that mirrors its value;
//   - `name` and `disabled` for that input and itself;
//   - `reset(v)` after a form reset, with the value the control now has (its default, or a controlled value): the
//     field takes it without counting it as a change, and returns to untouched and unvalidated.
// The rest is for the field's own parts.
//
// What the browser already does is left to it: a FieldLabel is a native `<label for>`, and the native input's
// `ValidityState` is what the native constraints are read from. `:user-invalid` and `:invalid` on that input are
// the browser's own answer and need no attribute. The field's `data-*` state stays, because it is not the
// browser's: `data-invalid` also counts `validate`, the `invalid` prop and the form's errors, and follows the
// validation mode; touched, dirty and filled have no selector; and the root, label, description, error and a
// group are not form controls, so `:disabled` and `:focus` don't apply to them. A native input takes
// `fieldInputProps`, which leaves out `data-disabled` and `data-focused`; a custom control (a Select trigger, a
// slider thumb's input) keeps `fieldControlProps` and all of them.
export type FieldContext = {
  // The id the control's focusable element carries: FieldLabel's `for`. Set by fieldControlProps.
  controlId: string;
  // FieldLabel's id while one is mounted: `aria-labelledby` for a control a `for` can't name (a group).
  labelId: string | undefined;
  // FieldDescription ids, then FieldError's while it shows: the control's `aria-describedby`.
  describedBy: string | undefined;
  name: string | undefined;
  disabled: boolean;
  state: FieldState;
  validity: FieldValidityData;
  initialValue: unknown;
  setValue: (value: unknown) => void;
  reset: (value: unknown) => void;
  setInput: (element: NativeControl) => void;
  setControl: (element: HTMLElement) => void;
  setFocused: (focused: boolean) => void;
  setLabelId: (id: string | undefined) => void;
  addDescription: (id: string) => void;
  removeDescription: (id: string) => void;
  setErrorId: (id: string | undefined) => void;
};

export const field = createContext<Accessor<FieldContext | undefined>>(() => undefined);

function stateAttributes(s: FieldState | undefined): PartProps {
  return {
    "data-disabled": s?.disabled ? "" : undefined,
    "data-touched": s?.touched ? "" : undefined,
    "data-dirty": s?.dirty ? "" : undefined,
    "data-valid": s?.valid === true ? "" : undefined,
    "data-invalid": s?.valid === false ? "" : undefined,
    "data-filled": s?.filled ? "" : undefined,
    "data-focused": s?.focused ? "" : undefined,
  };
}

export function fieldStateAttributes(s: Accessor<FieldState | undefined>): Accessor<PartProps> {
  return createMemo<PartProps>(() => stateAttributes(s()));
}

// What a control's focusable element needs to take part in a field: its id (FieldLabel's `for`),
// `aria-describedby`, `aria-invalid`, the state attributes, and focus tracking. Nothing outside a field.
export function fieldControlProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps> {
  const focus = action(function* (): Generator<unknown, void, any> {
    if (f()) {
      f()!.setFocused(true);
    }
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    if (f()) {
      f()!.setFocused(false);
    }
  });
  const setControl = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    if (f()) {
      f()!.setControl(element);
    }
  });
  return createMemo<PartProps>(() =>
    f()
      ? {
          id: f()!.controlId,
          "aria-describedby": f()!.describedBy,
          "aria-invalid": f()!.state.valid === false ? "true" : undefined,
          ref: setControl,
          onFocus: focus,
          onBlur: blur,
          ...stateAttributes(f()!.state),
        }
      : {},
  );
}

// fieldControlProps for a native form control (an <input>, which Input, FieldControl, Checkbox and Switch are):
// without `data-disabled` and `data-focused`, which `:disabled` and `:focus` express on the element.
export function fieldInputProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps> {
  const base = fieldControlProps(f);
  return createMemo<PartProps>(() => ({ ...base(), "data-disabled": undefined, "data-focused": undefined }));
}

// The same for a group of controls (radio group, checkbox group): labelled by FieldLabel's id, focused while focus
// is anywhere inside it, blurred when focus leaves it.
export function fieldGroupProps(f: Accessor<FieldContext | undefined>): Accessor<PartProps> {
  const focusIn = action(function* (): Generator<unknown, void, any> {
    if (f()) {
      f()!.setFocused(true);
    }
  });
  const focusOut = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement; relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    if (f() && !event.currentTarget.contains(event.relatedTarget)) {
      f()!.setFocused(false);
    }
  });
  const setControl = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    if (f()) {
      f()!.setControl(element);
    }
  });
  return createMemo<PartProps>(() =>
    f()
      ? {
          "aria-labelledby": f()!.labelId,
          "aria-describedby": f()!.describedBy,
          "aria-invalid": f()!.state.valid === false ? "true" : undefined,
          ref: setControl,
          onFocusIn: focusIn,
          onFocusOut: focusOut,
          ...stateAttributes(f()!.state),
        }
      : {},
  );
}
