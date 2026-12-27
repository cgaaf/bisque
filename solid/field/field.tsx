// Generated from src/field/field.rx: change that.

import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  omit,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId } from "../../src/internal/impl/props.ts";
import {
  createFieldValidation,
  formErrorsFor,
  sameValue,
  isFilled,
  isEmptyView,
} from "../../src/internal/impl/field.ts";
import { form, type FormValidationMode, type FormValues } from "../form/form.tsx";
import { field, fieldStateAttributes, type FieldContext, type NativeControl } from "./context.tsx";
import { fieldControl, type FieldControlProps } from "./control.tsx";
import { fieldset } from "../fieldset/fieldset.tsx";
import { type DivProps, type LabelProps, type ParagraphProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type ValidityKey =
  | "badInput"
  | "customError"
  | "patternMismatch"
  | "rangeOverflow"
  | "rangeUnderflow"
  | "stepMismatch"
  | "tooLong"
  | "tooShort"
  | "typeMismatch"
  | "valueMissing";

// What `validate` returns: a message or messages when the value is invalid; nothing, "" or [] when it is valid.
export type ValidateResult = string | string[] | null | undefined;

export type FieldRootProps = {
  // Names the value in the form's values and errors, and the control's hidden input.
  name?: string;
  disabled?: boolean;
  // Custom validation, run after the native constraints pass.
  validate?: (value: unknown, formValues: FormValues) => ValidateResult;
  // When the field validates: after a submit attempt (then on every change), on blur, or on every change. The
  // browser checking the input (a native submit) always validates it. Default: the Form's, else "onBlur".
  validationMode?: FormValidationMode;
  // Marks the field invalid, as an external library decides.
  invalid?: boolean;
  // Controls the dirty state.
  dirty?: boolean;
  // Controls the touched state.
  touched?: boolean;
} & DivProps;

// Groups a control with its label, description and error, tracks its state and validates it.
export function FieldRoot(props: FieldRootProps) {
  const setValue = action(function* (next: unknown): Generator<unknown, void, any> {
    // Tested through a local: narrowing `hasInitial` itself would type the write below as `false` (rx-tsc).
    const first = !hasInitial();
    if (first) {
      setHasInitial(true);
      setInitial(next);
      writeValue(next);
      return;
    }
    if (sameValue(next, value())) {
      return;
    }
    writeValue(next);
    if (formCtx()) {
      setRetiredAnswer(formCtx()!.answer.id);
    }
    if (formCtx() && props.name !== undefined) {
      formCtx()!.clearError(props.name);
    }
    const onChange = mode() === "onChange" || (mode() === "onSubmit" && (formCtx()?.submitted ?? false));
    run(next, onChange ? "commit" : "revalidate", !sameValue(next, initial()));
  });
  // A form reset is not a user change: the field takes the control's value as it now is, without validating it,
  // and forgets that it was touched, changed or validated. A server's error for it is retired.
  const reset = action(function* (next: unknown): Generator<unknown, void, any> {
    writeValue(next);
    setTouchedState(false);
    run(next, "reset", false);
    if (formCtx()) {
      setRetiredAnswer(formCtx()!.answer.id);
    }
    if (formCtx() && props.name !== undefined) {
      formCtx()!.clearError(props.name);
    }
  });
  const setFocused = action(function* (next: boolean): Generator<unknown, void, any> {
    writeFocused(next);
    if (next) {
      return;
    }
    setTouchedState(true);
    if (mode() === "onBlur") {
      run(value(), "commit", false);
    }
  });
  const setControl = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeControl(element);
  });
  const setInput = action(function* (element: NativeControl): Generator<unknown, void, any> {
    writeInput(element);
  });
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const addDescription = action(function* (id: string): Generator<unknown, void, any> {
    setDescriptionIds((old) => [...old, id]);
  });
  const removeDescription = action(function* (id: string): Generator<unknown, void, any> {
    setDescriptionIds((old) => old.filter((other) => other !== id));
  });
  const setErrorId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeErrorId(id);
  });
  const formCtx = useContext(form);
  const set = useContext(fieldset);
  const [touchedState, setTouchedState] = createSignal<boolean>(false);
  const [focused, writeFocused] = createSignal<boolean>(false);
  const [hasInitial, setHasInitial] = createSignal<boolean>(false);
  const [initial, setInitial] = createSignal<unknown>(undefined);
  const [value, writeValue] = createSignal<unknown>(undefined);
  const [control, writeControl] = createSignal<HTMLElement | undefined>(undefined);
  const [input, writeInput] = createSignal<NativeControl | undefined>(undefined);
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const [descriptionIds, setDescriptionIds] = createSignal<string[]>([]);
  const [errorId, writeErrorId] = createSignal<string | undefined>(undefined);
  // The form answer that was current when the value last changed: its error for this field is retired.
  const [retiredAnswer, setRetiredAnswer] = createSignal<number>(-1);
  const controlId = createId("field-control");
  const isDisabled = createMemo(() => (set()?.disabled ?? false) || (props.disabled ?? false));
  // Outside a Form nothing submits the field through the library, so "onSubmit" would never run `validate`.
  const mode = createMemo(() => latest(() => props.validationMode) ?? formCtx()?.validationMode ?? "onBlur");
  // An error the form's handler came back with shows until the field changes, like any other. It is also about
  // the value that was sent, so it never shows on a field that was edited while the request was out.
  // The form's fields this one reads, each through its own equation: the form's context is rebuilt whenever any of
  // its fields changes.
  const answer = createMemo(() => formCtx()?.answer);
  const givenErrors = createMemo(() => formCtx()?.errors);
  const answered = createMemo(() =>
    props.name !== undefined &&
    answer() !== undefined &&
    answer()!.id !== retiredAnswer() &&
    sameValue(value(), answer()!.values[props.name])
      ? formErrorsFor(answer()!.errors, props.name)
      : formErrorsFor(undefined, undefined),
  );
  const passedIn = createMemo(() => formErrorsFor(givenErrors(), props.name));
  const formErrors = createMemo(() => (answered().length > 0 ? answered() : passedIn()));
  const externalInvalid = createMemo(() => props.invalid === true || formErrors().length > 0);
  const [checked, run] = createFieldValidation(
    createMemo(() => formCtx()?.registry),
    createMemo(() => ({
      name: latest(() => props.name),
      input: input(),
      control: control(),
      validate: props.validate,
      value: value(),
      disabled: isDisabled(),
      invalid: externalInvalid(),
    })),
  );
  const valid = createMemo(() => (externalInvalid() ? false : isDisabled() ? null : checked().state.valid));
  const errors = createMemo(() => (formErrors().length > 0 ? formErrors() : checked().errors));
  const validity = createMemo(() => ({
    state: { ...checked().state, valid: valid() },
    errors: errors(),
    error: errors().length > 0 ? errors()[0] : "",
    value: checked().value,
  }));
  // Equations of one value each, so `state` is rebuilt only when one of them changes, not on every keystroke.
  const isTouched = createMemo(() => props.touched ?? touchedState());
  const isDirty = createMemo(() => props.dirty ?? (hasInitial() && !sameValue(value(), initial())));
  const filled = createMemo(() => isFilled(value()));
  const state = createMemo(() => ({
    disabled: isDisabled(),
    touched: isTouched(),
    dirty: isDirty(),
    valid: valid(),
    filled: filled(),
    focused: focused(),
  }));
  const describedIds = createMemo(() =>
    errorId() !== undefined ? [...descriptionIds(), errorId()!] : descriptionIds(),
  );
  const describedBy = createMemo(() => (describedIds().length > 0 ? describedIds().join(" ") : undefined));
  const attrs = fieldStateAttributes(state);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(attrs(), props, [
        "name",
        "disabled",
        "validate",
        "validationMode",
        "invalid",
        "dirty",
        "touched",
      ]),
    ),
  );
  return (
    <FieldProvider
      value={createMemo(() => ({
        controlId: controlId,
        labelId: labelId(),
        describedBy: describedBy(),
        name: props.name,
        disabled: isDisabled(),
        state: state(),
        validity: validity(),
        initialValue: initial(),
        setValue: setValue,
        reset: reset,
        setInput: setInput,
        setControl: setControl,
        setFocused: setFocused,
        setLabelId: setLabelId,
        addDescription: addDescription,
        removeDescription: removeDescription,
        setErrorId: setErrorId,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </FieldProvider>
  );
}

export function FieldLabel(props: LabelProps) {
  const f = useContext(field);
  const id = createId("field-label");
  const attrs = fieldStateAttributes(createMemo(() => f()?.state));
  const merged = createMemo(() =>
    latest(() => mergeProps({ id: id, for: f()?.controlId, ...attrs() }, props)),
  );
  watch(
    () => [],
    () => {
      if (f()) {
        f()!.setLabelId(id);
      }
      return () => {
        if (f()) {
          f()!.setLabelId(undefined);
        }
      };
    },
  );
  return <label {...merged()}>{props.children}</label>;
}

export function FieldDescription(props: ParagraphProps) {
  const f = useContext(field);
  const id = createId("field-description");
  const attrs = fieldStateAttributes(createMemo(() => f()?.state));
  const merged = createMemo(() => latest(() => mergeProps({ id: id, ...attrs() }, props)));
  watch(
    () => [],
    () => {
      if (f()) {
        f()!.addDescription(id);
      }
      return () => {
        if (f()) {
          f()!.removeDescription(id);
        }
      };
    },
  );
  return <p {...merged()}>{props.children}</p>;
}

export type FieldErrorProps = {
  // When to show: by default while the field is invalid; a validity key shows it only for that failure; `true`
  // always.
  match?: boolean | ValidityKey;
} & DivProps;

function isMatch(match: boolean | ValidityKey | undefined, field: FieldContext): boolean {
  return match === true
    ? true
    : match === undefined || match === false
      ? field.state.valid === false
      : field.validity.state[match];
}

// Shows the field's error message (or messages, as a list), or its own children instead.
export function FieldError(props: FieldErrorProps) {
  const children = createMemo(() => props.children);
  const f = useContext(field);
  const id = createId("field-error");
  const shown = createMemo(
    () =>
      f() !== undefined &&
      isMatch(
        latest(() => props.match),
        f()!,
      ),
  );
  const messages = createMemo(() => f()?.validity.errors ?? []);
  const attrs = fieldStateAttributes(createMemo(() => f()?.state));
  const merged = createMemo(() => latest(() => mergePropsExcept({ id: id, ...attrs() }, props, ["match"])));
  watch(
    () => [shown()] as const,
    ([$0]) => {
      if ($0 && f()) {
        f()!.setErrorId(id);
        return () => {
          f()!.setErrorId(undefined);
        };
      }
    },
  );
  return (
    <div aria-live="polite" aria-atomic="true" style={{ display: "contents" }}>
      <Show when={shown()}>
        <div {...merged()}>
          <Show
            when={!isEmptyView(children())}
            fallback={
              <Show when={messages().length > 1} fallback={<>{f()?.validity.error}</>}>
                <ul>
                  <For each={messages()}>{(message) => <li>{message}</li>}</For>
                </ul>
              </Show>
            }
          >
            {children()}
          </Show>
        </div>
      </Show>
    </div>
  );
}

// FieldValidity's children read the field's validity from this context: what Base UI passes to a render function.
export type FieldValidityState = {
  validity: import("../../src/internal/impl/field.ts").ValidityFlags;
  errors: string[];
  error: string;
  value: unknown;
  initialValue: unknown;
};

export const fieldValidity = createContext<Accessor<FieldValidityState>>();

export function FieldValidity(props: { children?: JSX.Element }) {
  const f = useContext(field);
  return (
    <FieldValidityProvider
      value={createMemo(() => ({
        validity: f()?.validity.state ?? {
          badInput: false,
          customError: false,
          patternMismatch: false,
          rangeOverflow: false,
          rangeUnderflow: false,
          stepMismatch: false,
          tooLong: false,
          tooShort: false,
          typeMismatch: false,
          valueMissing: false,
          valid: null,
        },
        errors: f()?.validity.errors ?? [],
        error: f()?.validity.error ?? "",
        value: f()?.validity.value,
        initialValue: f()?.initialValue,
      }))}
    >
      {<>{props.children}</>}
    </FieldValidityProvider>
  );
}

export function FieldControl(props: FieldControlProps) {
  const f = useContext(field);
  const rest = omit(props, "value", "defaultValue", "onValueChange", "disabled", "children");
  const own = fieldControl(
    f,
    createMemo(() => props.value),
    untrack(() => props.defaultValue ?? ""),
    createMemo(() => props.onValueChange),
    createMemo(() => props.disabled === true),
  );
  const merged = createMemo(() =>
    mergeProps(
      own(),
      latest(() => rest),
    ),
  );
  return <input {...merged()} />;
}

// A context is its own provider. These are names JSX takes for a component.
const FieldProvider = field;
const FieldValidityProvider = fieldValidity;
