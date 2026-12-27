// Generated from src/number-field/number-field.rx: change that.

import {
  Show,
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
import { Portal } from "@solidjs/web";
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import {
  formatNumberValue,
  parseNumberText,
  isNumberText,
  validateNumber,
  isFocused,
  focusInputEnd,
  restoreInputText,
  createPressAndHold,
  createScrub,
} from "../../src/internal/impl/number-field.ts";
import { field, type FieldContext, fieldControlProps, fieldStateAttributes } from "../field/context.tsx";
import {
  type DivProps,
  type InputProps,
  type ButtonProps,
  type SpanProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// What changed the value.
export type NumberFieldChangeReason =
  | "input-change"
  | "input-clear"
  | "input-blur"
  | "keyboard"
  | "increment-press"
  | "decrement-press"
  | "wheel"
  | "scrub";

export type NumberFieldChangeDetails = { reason: NumberFieldChangeReason };

// The key state a step reads: Shift takes the large step, Alt the small one.
export type StepModifiers = { shiftKey: boolean; altKey: boolean };

export type NumberFieldContext = {
  // null while the input is empty.
  value: number | null;
  // What the input shows: the typed text while editing, else the formatted value.
  inputValue: string;
  editing: boolean;
  min: number | undefined;
  max: number | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  scrubbing: boolean;
  locale: string | string[] | undefined;
  format: Intl.NumberFormatOptions | undefined;
  allowWheelScrub: boolean;
  // The text input's id: the steppers' `aria-controls` (the field's control id inside a field).
  inputId: string;
  field: FieldContext | undefined;
  setInput: (element: HTMLInputElement) => void;
  setInputId: (id: string | undefined) => void;
  setScrubbing: (scrubbing: boolean) => void;
  focusInput: () => void;
  // Steps from `base` (or, if null, sets the in-range value nearest 0) by the step `modifiers` pick, `times` times,
  // in `direction` (1 or -1); commits the change at once when `commitNow`.
  stepFrom: (
    base: number | null,
    direction: number,
    times: number,
    modifiers: StepModifiers | undefined,
    reason: NumberFieldChangeReason,
    commitNow: boolean,
  ) => void;
  // The input's text changed.
  type: (text: string) => void;
  // The input lost focus: parse what was typed, clamp it and show it formatted.
  finishEditing: () => void;
  // Sets the value outright (Home and End).
  jump: (next: number, reason: NumberFieldChangeReason) => void;
  commit: (reason: NumberFieldChangeReason) => void;
};

export const numberField = createContext<Accessor<NumberFieldContext>>();

export type NumberFieldRootProps = {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: NumberFieldChangeDetails) => void;
  // When a change is final: on blur after typing, on each key, wheel turn and stepper click, and on release after
  // holding a stepper or scrubbing.
  onValueCommitted?: (value: number | null, details: NumberFieldChangeDetails) => void;
  min?: number;
  max?: number;
  // Arrow keys and the steppers. Default 1.
  step?: number;
  // With Alt. Default 0.1.
  smallStep?: number;
  // With Shift. Default 10.
  largeStep?: number;
  // Snap a step to a multiple of the step from `min` (or 0).
  snapOnStep?: boolean;
  // Let typed values outside [min, max] stand (steps still clamp); the field is then invalid, natively.
  allowOutOfRange?: boolean;
  // Turn the wheel over the focused input to step.
  allowWheelScrub?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot), a hidden number input submits the value with the form.
  name?: string;
  form?: string;
  // How the value is shown, and how typed text is read.
  format?: Intl.NumberFormatOptions;
  locale?: string | string[];
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;

// The state attributes every part carries.
function numberFieldState(c: Accessor<NumberFieldContext>): Accessor<PartProps> {
  const attrs = fieldStateAttributes(createMemo(() => c().field?.state));
  return createMemo<PartProps>(() => ({
    ...attrs(),
    "data-disabled": c().disabled ? "" : undefined,
    "data-readonly": c().readOnly ? "" : undefined,
    "data-required": c().required ? "" : undefined,
    "data-scrubbing": c().scrubbing ? "" : undefined,
  }));
}

export function NumberFieldRoot(props: NumberFieldRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that updates this field: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the field would be held with it.
  const change = action(function* (
    next: number | null,
    reason: NumberFieldChangeReason,
  ): Generator<unknown, void, any> {
    setLocal({ value: next });
    setUncontrolled(next);
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next, { reason: reason });
      });
    }
  });
  const endLocal = action(function* (next: number | null): Generator<unknown, void, any> {
    // Tested through a local: narrowing `local` itself would type the write below (rx-tsc).
    const shown = local();
    if (shown !== undefined && shown.value === next) {
      setLocal(undefined);
    }
  });
  // Every change is followed by a commit (a key, a stepper's release, a blur after typing). The value shown is let go
  // in a change of its own right after the owner's commit handler has run (a nested `onFlush`): by then an
  // optimistic owner's guess is showing, and an owner that waits for its server shows its own value until it writes
  // the new one. Never in the owner's change: a write there would join its hold, and the next change's with it. A
  // newer value is left for its own commit to let go.
  const commitValue = action(function* (
    next: number | null,
    reason: NumberFieldChangeReason,
  ): Generator<unknown, void, any> {
    const report = props.onValueCommitted;
    onFlush(() => {
      if (report) {
        report(next, { reason: reason });
      }
      onFlush(() => {
        endLocal(next);
      });
    });
  });
  const commit = action(function* (reason: NumberFieldChangeReason): Generator<unknown, void, any> {
    commitValue(current(), reason);
  });
  const stepFrom = action(function* (
    base: number | null,
    direction: number,
    times: number,
    modifiers: StepModifiers | undefined,
    reason: NumberFieldChangeReason,
    commitNow: boolean,
  ): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const small = modifiers?.altKey ?? false;
    const amount =
      (small ? (props.smallStep ?? 0.1) : modifiers?.shiftKey ? (props.largeStep ?? 10) : stepSize()) * times;
    const next =
      base === null
        ? validateNumber(0, undefined, props.min, props.max, props.format, false, false, true)
        : validateNumber(
            base + amount * direction,
            amount * direction,
            props.min,
            props.max,
            props.format,
            props.snapOnStep ?? false,
            small,
            true,
          );
    setEditing(false);
    if (next === current()) {
      return;
    }
    change(next, reason);
    if (commitNow) {
      commitValue(next, reason);
    }
  });
  const jump = action(function* (
    next: number,
    reason: NumberFieldChangeReason,
  ): Generator<unknown, void, any> {
    setEditing(false);
    if (next === current()) {
      return;
    }
    change(next, reason);
    commitValue(next, reason);
  });
  const type = action(function* (text: string): Generator<unknown, void, any> {
    if (text.trim() === "") {
      setDraft(text);
      setEditing(true);
      if (current() !== null) {
        change(null, "input-clear");
      }
      return;
    }
    const allowNegative = (props.min ?? -1) < 0 || (props.allowOutOfRange ?? false);
    if (!isNumberText(text, props.locale, props.format, allowNegative)) {
      // Not a number: put back what was there.
      if (input()) {
        restoreInputText(input()!, editing() ? draft() : formatted());
      }
      return;
    }
    setDraft(text);
    setEditing(true);
    const parsed = parseNumberText(text, props.locale, props.format);
    if (parsed === null) {
      return;
    }
    const next = validateNumber(
      parsed,
      undefined,
      props.min,
      props.max,
      props.format,
      false,
      false,
      !(props.allowOutOfRange ?? false),
    );
    if (next !== current()) {
      change(next, "input-change");
    }
  });
  const finishEditing = action(function* (): Generator<unknown, void, any> {
    // Tested through a local: narrowing `editing` itself would type the write below as `true` (rx-tsc).
    const wasEditing = editing();
    if (!wasEditing || isDisabled() || isReadOnly()) {
      return;
    }
    setEditing(false);
    if (draft().trim() === "") {
      if (current() !== null) {
        change(null, "input-clear");
      }
      commitValue(null, "input-clear");
      return;
    }
    const parsed = parseNumberText(draft(), props.locale, props.format);
    // Text that isn't a number (a lone separator): show the value again.
    if (parsed === null) {
      return;
    }
    const next = validateNumber(
      parsed,
      undefined,
      props.min,
      props.max,
      props.format,
      false,
      false,
      !(props.allowOutOfRange ?? false),
    );
    if (next !== current()) {
      change(next, "input-blur");
    }
    commitValue(next, "input-blur");
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeInput(element);
  });
  const setInputId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    setOwnInputId(id);
  });
  const setScrubbing = action(function* (next: boolean): Generator<unknown, void, any> {
    writeScrubbing(next);
  });
  const focusInput = action(function* (): Generator<unknown, void, any> {
    focusInputEnd(input());
  });
  const setHiddenInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    if (f()) {
      f()!.setInput(element);
    }
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<number | null>(
    untrack(() => props.defaultValue ?? null),
  );
  const [draft, setDraft] = createSignal("");
  const [editing, setEditing] = createSignal(false);
  const [scrubbing, writeScrubbing] = createSignal(false);
  const [input, writeInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const [ownInputId, setOwnInputId] = createSignal<string | undefined>(undefined);
  // The value this field moved to and is showing until its owner has answered the commit: from a step, a key or
  // typing until `onValueCommitted` has run. An owner that saves only what is committed (`value={saved}`, written
  // or guessed in `onValueCommitted`) leaves `value` where it was until then; the field shows what it moved to
  // meanwhile, then what the owner decided: its guess, its new value, or its old one while its save is out.
  const [local, setLocal] = createSignal<{ value: number | null } | undefined>(undefined);
  // Controlled whenever `value` is given, null (empty) included.
  // `value`, `disabled` and `readOnly` are often read from an answer that can fail (`value={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the field's.
  const safe: NumberFieldRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => safe.disabled ?? false);
  const givenReadOnly = createMemo(() => safe.readOnly ?? false);
  const owned = createMemo(() => (givenValue() !== undefined ? givenValue()! : uncontrolled()));
  const current = createMemo(() => (local() !== undefined ? local()!.value : owned()));
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => givenReadOnly());
  const isRequired = createMemo(() => props.required ?? false);
  const stepSize = createMemo(() => latest(() => props.step) ?? 1);
  const formatted = createMemo(() => formatNumberValue(current(), props.locale, props.format));
  const generatedId = createId("number-field-input");
  const self = createMemo(() => ({
    value: current(),
    inputValue: editing() ? draft() : formatted(),
    editing: editing(),
    min: props.min,
    max: props.max,
    disabled: isDisabled(),
    readOnly: isReadOnly(),
    required: isRequired(),
    scrubbing: scrubbing(),
    locale: props.locale,
    format: props.format,
    allowWheelScrub: props.allowWheelScrub ?? false,
    inputId: ownInputId() ?? (f() ? f()!.controlId : generatedId),
    field: f(),
    setInput: setInput,
    setInputId: setInputId,
    setScrubbing: setScrubbing,
    focusInput: focusInput,
    stepFrom: stepFrom,
    type: type,
    finishEditing: finishEditing,
    jump: jump,
    commit: commit,
  }));
  const min = createMemo(() => safe.min);
  const max = createMemo(() => safe.max);
  const name = createMemo(() => safe.name);
  const form = createMemo(() => safe.form);
  const inputName = createMemo(() => latest(() => name()) ?? f()?.name);
  const state = numberFieldState(self);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(state(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "onValueCommitted",
        "min",
        "max",
        "step",
        "smallStep",
        "largeStep",
        "snapOnStep",
        "allowOutOfRange",
        "allowWheelScrub",
        "disabled",
        "readOnly",
        "required",
        "name",
        "form",
        "format",
        "locale",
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
    <NumberFieldProvider value={self}>
      <>
        <div {...merged()}>{safe.children}</div>
        <Show when={inputName() !== undefined || f() !== undefined}>
          <input
            type="number"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={inputName()}
            form={form()}
            min={min()}
            max={max()}
            step="any"
            value={current() === null ? "" : `${current()}`}
            disabled={isDisabled()}
            readonly={isReadOnly()}
            required={isRequired()}
            ref={setHiddenInput}
          />
        </Show>
      </>
    </NumberFieldProvider>
  );
}

// Groups the input and the steppers.
export function numberFieldGroup(c: Accessor<NumberFieldContext>): Accessor<PartProps> {
  const state = numberFieldState(c);
  return createMemo<PartProps>(() => ({ ...state(), role: "group" }));
}

export function NumberFieldGroup(props: DivProps) {
  const c = useContext(numberField);
  const own = numberFieldGroup(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// What a step from the input starts from: the typed text while editing, else the value.
function stepBase(c: Accessor<NumberFieldContext>): Accessor<number | null> {
  return createMemo<number | null>(() =>
    c().editing ? (parseNumberText(c().inputValue, c().locale, c().format) ?? c().value) : c().value,
  );
}

// The text input. Arrow Up/Down step (Shift: large step, Alt: small step), Home/End go to min/max when set,
// the wheel steps while focused (with `allowWheelScrub`), and blur parses, clamps and formats what was typed.
export function numberFieldInput(c: Accessor<NumberFieldContext>): Accessor<PartProps> {
  const writeInput = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElement(input);
    c().setInput(input);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented || c().readOnly || c().disabled) {
      return;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      c().stepFrom(start(), event.key === "ArrowUp" ? 1 : -1, 1, event, "keyboard", true);
    } else {
      if (event.key === "Home" && c().min !== undefined) {
        event.preventDefault();
        c().jump(c().min!, "keyboard");
      } else {
        if (event.key === "End" && c().max !== undefined) {
          event.preventDefault();
          c().jump(c().max!, "keyboard");
        }
      }
    }
  });
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    if (c().readOnly || c().disabled) {
      return;
    }
    c().type(event.currentTarget.value);
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    c().finishEditing();
  });
  const wheel = action(function* (
    event: WheelEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    if (
      !c().allowWheelScrub ||
      c().disabled ||
      c().readOnly ||
      event.ctrlKey ||
      !isFocused(event.currentTarget)
    ) {
      return;
    }
    const horizontal =
      (event.deltaX < 0 ? -event.deltaX : event.deltaX) > (event.deltaY < 0 ? -event.deltaY : event.deltaY);
    const delta = event.shiftKey && horizontal ? event.deltaX : event.deltaY;
    if (delta === 0 || (!event.shiftKey && horizontal)) {
      return;
    }
    event.preventDefault();
    c().stepFrom(start(), delta > 0 ? -1 : 1, 1, event, "wheel", true);
  });
  const [element, setElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setInput = createRef(writeInput);
  // Disabled while it had focus (`disabled={pending? setting}`), the input takes focus back when re-enabled.
  createFocusKeeper(
    element,
    createMemo(() => c().disabled),
  );
  const base = fieldControlProps(createMemo(() => c().field));
  const state = numberFieldState(c);
  const start = stepBase(c);
  const own = createMemo(() => ({
    ...state(),
    id: c().inputId,
    type: "text",
    inputmode: "numeric",
    autocomplete: "off",
    autocorrect: "off",
    spellcheck: "false",
    "aria-roledescription": "Number field",
    value: c().inputValue,
    disabled: c().disabled ? true : undefined,
    readonly: c().readOnly ? true : undefined,
    required: c().required ? true : undefined,
    onKeyDown: keyDown,
    onInput: input,
    onBlur: blur,
    onWheel: wheel,
    ref: setInput,
  }));
  return createMemo<PartProps>(() => mergeProps(base(), own()));
}

export function NumberFieldInput(props: Omit<InputProps, "value" | "type">) {
  const c = useContext(numberField);
  // An id of the consumer's is the one the steppers point at.
  const ownId = createMemo(() => (latest(() => props.id) ? `${latest(() => props.id)}` : undefined));
  const own = numberFieldInput(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  watch(
    () => [ownId()] as const,
    ([$0]) => {
      c().setInputId($0);
      return () => {
        c().setInputId(undefined);
      };
    },
  );
  return <input {...merged()} />;
}

// A stepper button: click to step once, hold to repeat. Disabled at its bound. Not in the tab order (the input
// steps with the arrow keys), but not hidden from touch screen readers.
export function numberFieldStepper(
  c: Accessor<NumberFieldContext>,
  direction: Accessor<number>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const tick = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    c().stepFrom(c().value, direction(), 1, event, reason(), false);
  });
  const stop = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    c().commit(reason());
  });
  const down = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented || event.button !== 0 || isDisabled() || c().readOnly) {
      return;
    }
    if (event.pointerType !== "touch" && event.pointerType !== "pen") {
      // Keep focus in the input, so the keyboard can carry on.
      event.preventDefault();
      c().focusInput();
      c().stepFrom(start(), direction(), 1, event, reason(), false);
    }
    hold.press(event);
  });
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented || isDisabled() || c().readOnly || hold.skipClick(event)) {
      return;
    }
    c().stepFrom(start(), direction(), 1, event, reason(), true);
  });
  const up = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    hold.release(event);
  });
  const move = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    hold.move(event);
  });
  const enter = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    hold.enter(event);
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    hold.leave();
  });
  const state = numberFieldState(c);
  const atBound = createMemo(
    () =>
      c().value !== null &&
      (direction() > 0
        ? c().max !== undefined && c().value! >= c().max!
        : c().min !== undefined && c().value! <= c().min!),
  );
  const isDisabled = createMemo(() => disabled() || c().disabled || atBound());
  const reason = createMemo<NumberFieldChangeReason>(() =>
    direction() > 0 ? "increment-press" : "decrement-press",
  );
  const start = stepBase(c);
  const hold = createPressAndHold(
    createMemo(() => isDisabled() || c().readOnly),
    tick,
    stop,
  );
  return createMemo<PartProps>(() => ({
    ...state(),
    type: "button",
    tabindex: "-1",
    "aria-label": direction() > 0 ? "Increase" : "Decrease",
    "aria-controls": c().inputId,
    disabled: isDisabled() || c().readOnly ? true : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    style: { "user-select": "none", "-webkit-user-select": "none" },
    onPointerDown: down,
    onPointerUp: up,
    onPointerMove: move,
    onMouseEnter: enter,
    onMouseLeave: leave,
    onClick: click,
  }));
}

export function NumberFieldIncrement(props: ButtonProps) {
  const c = useContext(numberField);
  const own = numberFieldStepper(
    c,
    () => 1,
    createMemo(() => latest(() => (props.disabled === undefined ? false : props.disabled)) === true),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["disabled"])));
  return <button {...merged()}>{props.children}</button>;
}

export function NumberFieldDecrement(props: ButtonProps) {
  const c = useContext(numberField);
  const own = numberFieldStepper(
    c,
    createMemo(() => -1),
    createMemo(() => latest(() => (props.disabled === undefined ? false : props.disabled)) === true),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["disabled"])));
  return <button {...merged()}>{props.children}</button>;
}

export type NumberFieldScrubAreaContext = {
  scrubbing: boolean;
  // Where the virtual cursor is (its top-left corner, in px from the viewport's), and whether it shows.
  x: number;
  y: number;
  cursor: boolean;
  direction: "horizontal" | "vertical";
  setCursor: (element: HTMLElement) => void;
};

export const numberFieldScrubArea = createContext<Accessor<NumberFieldScrubAreaContext>>();

export type NumberFieldScrubAreaProps = {
  // The axis the pointer moves along to scrub. Default "horizontal".
  direction?: "horizontal" | "vertical";
  // Px of movement per step. Default 2.
  pixelSensitivity?: number;
  // How far, in px, the virtual cursor may go from the area before it wraps to the other side. Default: the
  // viewport's edges.
  teleportDistance?: number;
  children?: JSX.Element;
} & Omit<SpanProps, "children">;

// Press and drag to change the value: right (or up, vertically) increases it. The pointer is locked while
// scrubbing; NumberFieldScrubAreaCursor is the cursor shown instead.
export function NumberFieldScrubArea(props: NumberFieldScrubAreaProps) {
  const setArea = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeArea(element);
  });
  const setCursor = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setCursorElement(element);
  });
  const scrubbingChange = action(function* (next: boolean): Generator<unknown, void, any> {
    c().setScrubbing(next);
  });
  const step = action(function* (delta: number, event: PointerEvent): Generator<unknown, void, any> {
    c().stepFrom(c().value, delta < 0 ? -1 : 1, delta < 0 ? -delta : delta, event, "scrub", false);
  });
  const end = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    c().commit("scrub");
  });
  const c = useContext(numberField);
  const [area, writeArea] = createSignal<HTMLElement | undefined>(undefined);
  const [cursorElement, setCursorElement] = createSignal<HTMLElement | undefined>(undefined);
  const axis = createMemo(() => latest(() => props.direction) ?? "horizontal");
  const scrub = createScrub(
    area,
    cursorElement,
    createMemo(() => ({
      enabled: !c().disabled && !c().readOnly,
      direction: axis(),
      pixelSensitivity: latest(() => props.pixelSensitivity) ?? 2,
      teleportDistance: latest(() => props.teleportDistance),
    })),
    scrubbingChange,
    step,
    end,
  );
  const state = numberFieldState(c);
  const own = createMemo(() => ({
    ...state(),
    role: "presentation",
    "data-direction": axis(),
    style: { "touch-action": "none", "user-select": "none", "-webkit-user-select": "none" },
    ref: setArea,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["direction", "pixelSensitivity", "teleportDistance"])),
  );
  return (
    <NumberFieldScrubAreaProvider
      value={createMemo(() => ({
        scrubbing: scrub.scrubbing,
        x: scrub.x,
        y: scrub.y,
        cursor: scrub.cursor,
        direction: axis(),
        setCursor: setCursor,
      }))}
    >
      <span {...merged()}>{props.children}</span>
    </NumberFieldScrubAreaProvider>
  );
}

// The cursor shown while scrubbing with a mouse (the real one is locked and hidden), rendered into the body and
// positioned where the virtual pointer is. Give it a size and an icon.
export function NumberFieldScrubAreaCursor(props: SpanProps) {
  const c = useContext(numberField);
  const s = useContext(numberFieldScrubArea);
  const state = numberFieldState(c);
  const own = createMemo(() => ({
    ...state(),
    role: "presentation",
    "data-direction": s().direction,
    style: {
      position: "fixed",
      top: "0",
      left: "0",
      "pointer-events": "none",
      transform: `translate3d(${s().x}px, ${s().y}px, 0)`,
    },
    ref: s().setCursor,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show when={s().scrubbing && s().cursor}>
      <Portal>
        <span {...merged()}>{props.children}</span>
      </Portal>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const NumberFieldProvider = numberField;
const NumberFieldScrubAreaProvider = numberFieldScrubArea;
