// Generated from src/internal/segmented-field.rx: change that.

// The segmented field Date Field and Time Field share (src/date-field, src/time-field): one spinbutton per segment
// (month / day / year; hour / minute / second / AM-PM), in the locale's order with its literals, inside a group.
// Behaviour reference: React Aria's DateField and TimeField (useDateField, useDateSegment); Base UI has none.
//
// The two families differ only in their value's type and options, so everything else is here: the state
// (`segmentedFieldState`, called by each family's Root, which provides it under the family's own context), and the
// props of the root, the input and a segment. The value crosses this module as its form string (`2026-11-17`,
// `13:45`, "" while empty or incomplete): plain, comparable with `==`, safe in a source, and what the hidden input
// submits. Each family turns it into a Temporal value at its edge (parseDate / parseTime).
//
// What a field holds while it is edited is `SegmentValues` (numbers or undefined per segment), not the value: a
// partly filled field has segments but no value. The edit (`draft`) is shown while the value is the one it made
// (`key`) or the one it started from (`base`: an owner that hasn't taken the change yet, or keeps its value). A
// value that becomes anything else (a controlled `value` set from outside, a picker's calendar, a form reset)
// ends the edit, in the same flush (`createDraft`).
//
// Segments are contenteditable spans, chosen for phones: a soft keyboard opens only for an editable element, and its
// characters arrive as `beforeinput` (its `keydown` reports "Unidentified"). Checked in Chromium, Firefox and WebKit
// (not on a phone): a contenteditable span gets a cancellable `beforeinput` per typed character, and a focusable
// span with `tabindex` gets `keydown` alone. Characters are read from `beforeinput`
// (cancelled, so the element's text never changes); navigation, stepping and Backspace/Delete from `keydown`
// (WebKit fires no `beforeinput` for a Backspace with nothing before the caret). A composition can't be cancelled,
// so `input` puts the text back.
import {
  action,
  createMemo,
  createProjection,
  createSignal,
  latest,
  onFlush,
  untrack,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { createId, createRef } from "../../src/internal/impl/props.ts";
import {
  incrementSegment,
  setSegment,
  backspaceSegment,
  typeIntoSegment,
} from "../../src/internal/impl/date.ts";
import {
  segmentList,
  segmentsOfText,
  textOfSegments,
  hasAnySegment,
  shownDigits,
  createDraft,
  isTextOutOfRange,
  textOfPaste,
  pastedText,
  focusSegment,
  focusEntry,
  isRightToLeft,
  isSegment,
  restoreText,
  createIncompleteValidity,
} from "../../src/internal/impl/segmented-field.ts";
import { createFormReset, setInputValue } from "../../src/internal/impl/field.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { type FieldContext, fieldGroupProps, fieldStateAttributes } from "../field/context.tsx";
import {
  type FieldOptions,
  type SegmentValues,
  type SegmentKind,
  type KeyedSegment,
  type PartProps,
} from "../types.tsx";

export type SegmentedFieldState = {
  // The value as its form string; "" while empty or incomplete.
  text: string;
  // The segments and literals to render, keyed (kind, or `literal-<index>`), so an element survives a value change.
  segments: KeyedSegment[];
  options: FieldOptions;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  // Out of [min, max], or invalid by the root's `invalid` when given, else by the Field around it.
  invalid: boolean;
  // A segment has focus.
  focused: boolean;
  // Some segments are filled and others not.
  incomplete: boolean;
  // What names the field, for each segment's `aria-labelledby` (the segment's own label follows it).
  labelledBy: string | undefined;
  // Each segment's `aria-describedby`: the root's `describedBy` when given, else the enclosing Field's.
  describedBy: string | undefined;
  // A segment's `aria-valuetext` while it is empty.
  emptyText: string;
  field: FieldContext | undefined;
  input: HTMLElement | undefined;
  setInput: (element: HTMLElement) => void;
  // Steps segment `kind` by `delta`, wrapping (an empty one takes the placeholder value's).
  step: (kind: SegmentKind, delta: number) => void;
  // Sets segment `kind` to the value it shows (Home and End).
  jump: (kind: SegmentKind, to: number) => void;
  // Removes the last digit of segment `kind`, or empties it.
  erase: (kind: SegmentKind) => void;
  // Types a character into segment `kind`, moving focus on from `element` when the segment is complete.
  type: (kind: SegmentKind, key: string, element: HTMLElement) => void;
  // Sets the whole value from a form string (a paste).
  setText: (text: string) => void;
  segmentFocus: (kind: SegmentKind) => void;
  leave: () => void;
  // Focuses the first empty segment, or the last: for a picker giving focus back to its field.
  focus: () => void;
};

// The large step of PageUp/PageDown, per segment.
function largeStep(kind: SegmentKind): number {
  return kind === "year"
    ? 5
    : kind === "month"
      ? 2
      : kind === "day"
        ? 7
        : kind === "hour"
          ? 2
          : kind === "dayPeriod"
            ? 1
            : 15;
}

// The state of one field. Every value it takes is plain (strings, booleans, the options object), so a Temporal prop
// that is set again to an equal value rebuilds nothing. `hidden` is the root's hidden input (the one Field reads),
// when it renders one. `value` is the controlled form string (undefined: uncontrolled; "": controlled and empty),
// `defaultText` the uncontrolled default's. `onChange` is called in a change of its own with the new form string.
// `minText` and `maxText` bound it (form strings, as the hidden input's `min`/`max`); a value outside them is kept and
// marked invalid. `givenInvalid` and `givenDescribedBy` are an outer composition's (a picker that keeps the Field to
// itself): when given, they win over the Field's.
export function segmentedFieldState(
  value: Accessor<string | undefined>,
  defaultText: Accessor<string>,
  options: Accessor<FieldOptions>,
  disabled: Accessor<boolean>,
  readOnly: Accessor<boolean>,
  required: Accessor<boolean>,
  minText: Accessor<string | undefined>,
  maxText: Accessor<string | undefined>,
  labelledBy: Accessor<string | undefined>,
  emptyText: Accessor<string>,
  incompleteMessage: Accessor<string>,
  f: Accessor<FieldContext | undefined>,
  hidden: Accessor<HTMLInputElement | undefined>,
  givenInvalid: Accessor<boolean | undefined>,
  givenDescribedBy: Accessor<string | undefined>,
  onChange: Accessor<(text: string) => void>,
): Accessor<SegmentedFieldState> {
  const edit = action(function* (next: SegmentValues): Generator<unknown, void, any> {
    const text = textOfSegments(next, options());
    setDraft({ key: text, base: current(), values: next });
    if (text !== current()) {
      setHeld(text);
      const report = onChange();
      onFlush(() => {
        report(text);
      });
    }
  });
  const step = action(function* (kind: SegmentKind, delta: number): Generator<unknown, void, any> {
    setBuffer("");
    edit(incrementSegment(shown(), kind, delta, options()));
  });
  const jump = action(function* (kind: SegmentKind, to: number): Generator<unknown, void, any> {
    setBuffer("");
    edit(setSegment(shown(), kind, to, options()));
  });
  // What is left of the segment is the start of what is typed next: 2024, Backspace, 0 is 2020.
  const erase = action(function* (kind: SegmentKind): Generator<unknown, void, any> {
    const next = backspaceSegment(shown(), kind, options());
    setBuffer(shownDigits(next, kind, options()));
    edit(next);
  });
  const type = action(function* (
    kind: SegmentKind,
    key: string,
    element: HTMLElement,
  ): Generator<unknown, void, any> {
    const entry = typeIntoSegment(shown(), kind, buffer(), key, options());
    setBuffer(entry.buffer);
    if (entry.values !== shown()) {
      edit(entry.values);
    }
    if (entry.advance) {
      focusSegment(input(), element, 1);
    }
  });
  const setText = action(function* (text: string): Generator<unknown, void, any> {
    setBuffer("");
    edit(segmentsOfText(text, options()));
  });
  const segmentFocus = action(function* (kind: SegmentKind): Generator<unknown, void, any> {
    setActive(kind);
    setBuffer("");
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    setActive(undefined);
    setBuffer("");
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    focusEntry(input());
  });
  const setInput = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeInput(element);
  });
  // The form has put the hidden input back to its default attribute (none): the field goes back to its default, or
  // to the owner's value, and Field takes it as the value it starts from.
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = value() ?? initialText();
    setDraft(undefined);
    setBuffer("");
    if (value() === undefined && next !== held()) {
      setHeld(next);
      const report = onChange();
      onFlush(() => {
        report(next);
      });
    }
    setInputValue(hidden(), next);
    if (f()) {
      f()!.reset(next);
    }
  });
  // What a form reset puts back.
  const initialText = createMemo(() => untrack(() => defaultText()));
  const [held, setHeld] = createSignal(untrack(() => defaultText()));
  const [buffer, setBuffer] = createSignal("");
  const [active, setActive] = createSignal<string | undefined>(undefined);
  const [input, writeInput] = createSignal<HTMLElement | undefined>(undefined);
  const current = createMemo(() => latest(() => value() ?? held()));
  const [draft, setDraft] = createDraft(current);
  const shown = createMemo(() =>
    latest(() => (draft() !== undefined ? draft()!.values : segmentsOfText(current(), options()))),
  );
  const segmentsNow = createMemo(() => segmentList(shown(), options()));
  const segments = createProjection(() => segmentsNow(), [], { key: "key" });
  const incomplete = createMemo(() => current() === "" && hasAnySegment(shown(), options()));
  const outOfRange = createMemo(() => isTextOutOfRange(current(), minText(), maxText(), options()));
  const fieldInvalid = createMemo(() => f()?.state.valid === false);
  const invalid = createMemo(() => outOfRange() || (givenInvalid() ?? fieldInvalid()));
  const fieldDescribedBy = createMemo(() => f()?.describedBy);
  const describedBy = createMemo(() => givenDescribedBy() ?? fieldDescribedBy());
  const isFocused = createMemo(() => active() !== undefined);
  createIncompleteValidity(
    hidden,
    createMemo(() => (incomplete() ? incompleteMessage() : "")),
  );
  createFormReset(
    createMemo(() => hidden() ?? input()),
    reset,
  );
  const self = createMemo(() =>
    latest(() => ({
      text: current(),
      segments: segments,
      options: options(),
      disabled: disabled(),
      readOnly: readOnly(),
      required: required(),
      invalid: invalid(),
      focused: isFocused(),
      incomplete: incomplete(),
      labelledBy: labelledBy(),
      describedBy: describedBy(),
      emptyText: emptyText(),
      field: f(),
      input: input(),
      setInput: setInput,
      step: step,
      jump: jump,
      erase: erase,
      type: type,
      setText: setText,
      segmentFocus: segmentFocus,
      leave: leave,
      focus: focus,
    })),
  );
  watch(
    () => [current()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return self;
}

// The state attributes every part carries.
// Each field of the state is read into an equation of its own first, so the object is rebuilt only when one of them
// changes, not whenever the state object is (UNSTABLE_MEMO_OUTPUT).
function segmentedFieldAttributes(c: Accessor<SegmentedFieldState>): Accessor<PartProps> {
  const fieldState = createMemo(() => c().field?.state);
  const isDisabled = createMemo(() => c().disabled);
  const isReadOnly = createMemo(() => c().readOnly);
  const isRequired = createMemo(() => c().required);
  const isInvalid = createMemo(() => c().invalid);
  const isFocused = createMemo(() => c().focused);
  const attrs = fieldStateAttributes(fieldState);
  return createMemo<PartProps>(() => ({
    ...attrs(),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-readonly": isReadOnly() ? "" : undefined,
    "data-required": isRequired() ? "" : undefined,
    "data-invalid": isInvalid() ? "" : undefined,
    "data-focused": isFocused() ? "" : undefined,
  }));
}

// The field's group: what FieldLabel (or the root's own `aria-label`) names.
export function segmentedFieldRoot(c: Accessor<SegmentedFieldState>): Accessor<PartProps> {
  const fieldOf = createMemo(() => c().field);
  const isDisabled = createMemo(() => c().disabled);
  const isInvalid = createMemo(() => c().invalid);
  const group = fieldGroupProps(fieldOf);
  const state = segmentedFieldAttributes(c);
  return createMemo<PartProps>(() => ({
    ...group(),
    ...state(),
    role: "group",
    "aria-disabled": isDisabled() ? "true" : undefined,
    "aria-invalid": isInvalid() ? "true" : undefined,
  }));
}

// The box holding the segments. A press on its empty space, or on a literal, focuses the first empty segment (or
// the last, when every one is filled), as a press on a native input's padding would focus it.
export function segmentedFieldInput(c: Accessor<SegmentedFieldState>): Accessor<PartProps> {
  const writeInput = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    c().setInput(element);
  });
  const pointerDown = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented || event.button !== 0 || c().disabled || isSegment(event.target)) {
      return;
    }
    event.preventDefault();
    c().focus();
  });
  const focusOut = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement; relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      c().leave();
    }
  });
  const setInput = createRef(writeInput);
  // Disabled while a segment had focus (`disabled={pending? setting}`), the segment takes focus back when re-enabled.
  const element = createMemo(() => c().input);
  const isDisabled = createMemo(() => c().disabled);
  createFocusKeeper(element, isDisabled);
  const state = segmentedFieldAttributes(c);
  return createMemo<PartProps>(() => ({
    ...state(),
    ref: setInput,
    onPointerDown: pointerDown,
    onFocusOut: focusOut,
  }));
}

// One segment: an editable spinbutton, or a literal (`/`, `:`), which is hidden from assistive technology as the
// spinbuttons' labels already say what each part is. The element renders `segment.text` as its only content.
export function segmentedFieldSegment(
  c: Accessor<SegmentedFieldState>,
  segment: Accessor<KeyedSegment>,
): Accessor<PartProps> {
  const erase = action(function* (kind: SegmentKind, element: HTMLElement): Generator<unknown, void, any> {
    if (segment().value === undefined) {
      focusSegment(c().input, element, -1);
    } else {
      c().erase(kind);
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    const kind = segment().kind;
    if (kind === "literal" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const key = event.key;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      const forward = (key === "ArrowRight") !== isRightToLeft(event.currentTarget);
      focusSegment(c().input, event.currentTarget, forward ? 1 : -1);
      return;
    }
    const handled =
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "PageUp" ||
      key === "PageDown" ||
      key === "Home" ||
      key === "End" ||
      key === "Backspace" ||
      key === "Delete" ||
      key === "Enter";
    if (!handled) {
      return;
    }
    event.preventDefault();
    if (c().disabled || c().readOnly) {
      return;
    }
    if (key === "ArrowUp") {
      c().step(kind, 1);
    } else {
      if (key === "ArrowDown") {
        c().step(kind, -1);
      } else {
        if (key === "PageUp") {
          c().step(kind, largeStep(kind));
        } else {
          if (key === "PageDown") {
            c().step(kind, -largeStep(kind));
          } else {
            if (key === "Home") {
              c().jump(kind, segment().min);
            } else {
              if (key === "End") {
                c().jump(kind, segment().max);
              } else {
                if (key === "Backspace" || key === "Delete") {
                  erase(kind, event.currentTarget);
                }
              }
            }
          }
        }
      }
    }
  });
  // Every edit the browser would make is cancelled; typed characters (a soft keyboard's too) and a soft keyboard's
  // Backspace are applied to the segment instead.
  const beforeInput = action(function* (
    event: InputEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    event.preventDefault();
    const kind = segment().kind;
    if (kind === "literal" || c().disabled || c().readOnly) {
      return;
    }
    const inputType = event.inputType;
    if (inputType === "deleteContentBackward" || inputType === "deleteContentForward") {
      erase(kind, event.currentTarget);
      return;
    }
    if (
      inputType !== "insertText" &&
      inputType !== "insertReplacementText" &&
      inputType !== "insertCompositionText"
    ) {
      return;
    }
    const data = event.data ?? "";
    const whole = data.length > 1 ? textOfPaste(data, c().options) : undefined;
    if (whole !== undefined) {
      c().setText(whole);
    } else {
      if (data.length > 0) {
        c().type(kind, data.slice(-1), event.currentTarget);
      }
    }
  });
  const input = action(function* (
    event: Event & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    restoreText(event.currentTarget, segment().text);
  });
  // A pasted whole value (`2026-11-17`, `13:45`) fills every segment; anything else is ignored.
  const paste = action(function* (event: ClipboardEvent): Generator<unknown, void, any> {
    event.preventDefault();
    if (c().disabled || c().readOnly) {
      return;
    }
    const whole = textOfPaste(pastedText(event), c().options);
    if (whole !== undefined) {
      c().setText(whole);
    }
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    const kind = segment().kind;
    if (kind !== "literal") {
      c().segmentFocus(kind);
    }
  });
  const state = segmentedFieldAttributes(c);
  const id = createId("segment");
  const isDisabled = createMemo(() => c().disabled);
  const isReadOnly = createMemo(() => c().readOnly);
  const isRequired = createMemo(() => c().required);
  const isInvalid = createMemo(() => c().invalid);
  const labelledBy = createMemo(() => c().labelledBy);
  const describedBy = createMemo(() => c().describedBy);
  const emptyText = createMemo(() => c().emptyText);
  const kind = createMemo(() => segment().kind);
  const value = createMemo(() => segment().value);
  const min = createMemo(() => segment().min);
  const max = createMemo(() => segment().max);
  const label = createMemo(() => segment().label);
  const valueText = createMemo(() => segment().valueText);
  const editable = createMemo(() => segment().editable && !isDisabled() && !isReadOnly());
  return createMemo<PartProps>(() =>
    kind() === "literal"
      ? { "aria-hidden": "true", "data-type": "literal", "data-bisque-segment": "" }
      : {
          ...state(),
          role: "spinbutton",
          "data-bisque-segment": "",
          "data-type": kind(),
          "data-placeholder": value() === undefined ? "" : undefined,
          "aria-label": label(),
          id: id,
          "aria-labelledby": labelledBy() !== undefined ? `${labelledBy()} ${id}` : undefined,
          "aria-valuenow": value(),
          "aria-valuemin": min(),
          "aria-valuemax": max(),
          "aria-valuetext": valueText() ?? emptyText(),
          "aria-disabled": isDisabled() ? "true" : undefined,
          "aria-readonly": isReadOnly() ? "true" : undefined,
          "aria-required": isRequired() ? "true" : undefined,
          "aria-invalid": isInvalid() ? "true" : undefined,
          "aria-describedby": describedBy(),
          tabindex: isDisabled() ? undefined : "0",
          contenteditable: editable() ? "true" : undefined,
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
          enterkeyhint: "next",
          inputmode: kind() === "dayPeriod" ? "text" : "numeric",
          style: { "caret-color": "transparent" },
          onKeyDown: keyDown,
          onBeforeInput: beforeInput,
          onInput: input,
          onPaste: paste,
          onFocus: focus,
        },
  );
}
