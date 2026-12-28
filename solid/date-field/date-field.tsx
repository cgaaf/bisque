// Generated from src/date-field/date-field.rx: change that.

// Date Field: a date entered through one spinbutton per segment (month / day / year, in the locale's order with its
// literals), as React Aria's DateField does; Base UI has none. ARIA: each editable segment is a `spinbutton` with
// `aria-valuenow`/`-min`/`-max`/`-valuetext` and a label, inside a `group` labelled by the field.
//
// Why not `<input type="date">`: it is a segmented field in every engine, but it takes its locale from the browser,
// not from `lang` or the app; its partial input can't be read (the value stays "" until every segment is filled);
// Firefox has no selector to style its segments; and it ignores typed non-ASCII digits. It stays as the hidden
// input that submits the value, and whose native `min`, `max` and `required` checks Field reads.
//
// Behaviour is in ../internal/segmented-field.rx, shared with Time Field; this file gives it the date's types.
// The value is a `Temporal.PlainDate`. `onValueChange` reports a date whenever every segment is filled and the day
// exists (typing a year reports each year on the way: 2, 20, 202, 2026, as WebKit's native input
// do), and `undefined` when a complete date becomes incomplete. A date outside `min`/`max` is kept, not clamped: the
// field is invalid (`data-invalid`, and the hidden input's `rangeUnderflow`/`rangeOverflow` for Field).
//
// Composing (a Date Picker, a Date Range Picker): give the field a controlled `value` (null for empty) and take
// `onValueChange`; a value set from outside replaces a partial edit. A part placed inside the root reads
// `use dateField` and calls `c.focus()` to give focus back to the field (the first empty segment, or the last). A
// picker that keeps the Field to itself (`provide field = undefined` around the field) passes its validity and
// description on with `invalid` and `describedBy`: each segment then gets them as `aria-invalid`/`data-invalid` and
// `aria-describedby`, exactly as from a FieldRoot, the given values winning over a Field's. A
// range is two roots inside the picker's own `role="group"`, each with its own `aria-label` ("Start date", "End
// date"); each root is a group of its own. The props functions (`dateFieldRoot`, `dateFieldInput`,
// `dateFieldSegment`) put the behaviour on any element.
import { Show, action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { parseDate, dateToString } from "../../src/internal/impl/date.ts";
import {
  type SegmentedFieldState,
  segmentedFieldState,
  segmentedFieldRoot,
  segmentedFieldInput,
  segmentedFieldSegment,
} from "../internal/segmented-field.tsx";
import { field } from "../field/context.tsx";
import {
  type DivProps,
  type SpanProps,
  type PartProps,
  type PlainDate,
  type FieldOptions,
  type KeyedSegment,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type DateFieldContext = SegmentedFieldState & {
  // The date the segments make; undefined while any is empty or the day doesn't exist.
  value: PlainDate | undefined;
};

export const dateField = createContext<Accessor<DateFieldContext>>();

export type DateFieldRootProps = {
  // The date shown. `null` is controlled and empty; leaving it out lets the field hold its own value.
  value?: PlainDate | null;
  defaultValue?: PlainDate;
  // Called with the date when every segment is filled and the day exists, and with undefined when a complete date
  // becomes incomplete.
  onValueChange?: (value: PlainDate | undefined) => void;
  // The earliest date that is valid. A date before it is kept and marks the field invalid.
  min?: PlainDate;
  // The latest date that is valid. A date after it is kept and marks the field invalid.
  max?: PlainDate;
  // The locale whose segment order, literals and digits the field uses. Default: the browser's.
  locale?: string | string[];
  // What an empty segment starts from when stepped with the arrow keys. Default: today.
  placeholderValue?: PlainDate;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot), a hidden date input submits the value (`2026-11-17`) with the form;
  // nothing while it is incomplete.
  name?: string;
  form?: string;
  // Marks the field invalid from outside, as an enclosing FieldRoot's state would (a picker that keeps the Field
  // to itself passes its own). Given, it wins over the Field's; a date outside `min`/`max` is invalid either way.
  invalid?: boolean;
  // The ids that describe the field, for each segment's `aria-describedby`, as an enclosing FieldRoot's description
  // and error would. Given, it wins over the Field's.
  describedBy?: string;
  // An empty segment's `aria-valuetext`, in the app's language. Default: "Empty".
  emptyText?: string;
  // The validation message while some segments are filled and others not. Default: "Enter a complete date."
  incompleteMessage?: string;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;

// An id or id list the consumer gave (`id`, `aria-labelledby`), or none.
function idRef(given: string | false | undefined): string | undefined {
  return given === false || given === "" ? undefined : given;
}

export function DateFieldRoot(props: DateFieldRootProps) {
  const setHidden = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeHidden(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  // Called by the state in a change of its own, never in the one that updates the field.
  const report = action(function* (text: string): Generator<unknown, void, any> {
    if (props.onValueChange) {
      props.onValueChange(parseDate(text, undefined));
    }
  });
  const f = useContext(field);
  // `value` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: DateFieldRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => safe.disabled ?? false);
  const givenReadOnly = createMemo(() => safe.readOnly ?? false);
  const controlled = createMemo(() =>
    givenValue() === undefined ? undefined : givenValue() === null ? "" : dateToString(givenValue()!),
  );
  const defaultText = createMemo(() => dateToString(props.defaultValue));
  // Temporal props are held as their form strings: a prop set again to an equal date rebuilds nothing below.
  const minText = createMemo(() => dateToString(props.min));
  const maxText = createMemo(() => dateToString(props.max));
  const placeholderText = createMemo(() => dateToString(props.placeholderValue));
  const options = createMemo<FieldOptions>(() => ({
    type: "date",
    locale: props.locale,
    placeholderValue: parseDate(placeholderText(), undefined),
  }));
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => givenReadOnly());
  const isRequired = createMemo(() => props.required ?? false);
  const generatedId = createId("date-field");
  const rootId = createMemo<string>(() => idRef(props.id) ?? generatedId);
  const labelledBy = createMemo(
    () =>
      f()?.labelId ??
      idRef(safe["aria-labelledby"]) ??
      (safe["aria-label"] !== undefined ? rootId() : undefined),
  );
  // The hidden input that submits the value, and whose validity Field reads.
  const [hidden, writeHidden] = createSignal<HTMLInputElement | undefined>(undefined);
  const state = segmentedFieldState(
    controlled,
    defaultText,
    options,
    isDisabled,
    isReadOnly,
    isRequired,
    minText,
    maxText,
    labelledBy,
    createMemo(() => props.emptyText ?? "Empty"),
    createMemo(() => props.incompleteMessage ?? "Enter a complete date."),
    f,
    hidden,
    createMemo(() => props.invalid),
    createMemo(() => props.describedBy),
    () => report,
  );
  const text = createMemo(() => state().text);
  const date = createMemo(() => parseDate(text(), undefined));
  const self = createMemo(() => latest(() => ({ ...state(), value: date() })));
  const name = createMemo(() => safe.name);
  const form = createMemo(() => safe.form);
  const inputName = createMemo(() => latest(() => name()) ?? f()?.name);
  const own = dateFieldRoot(self);
  const withId = createMemo(() => ({ ...own(), id: rootId() }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(withId(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "min",
        "max",
        "locale",
        "invalid",
        "describedBy",
        "placeholderValue",
        "disabled",
        "readOnly",
        "required",
        "name",
        "form",
        "emptyText",
        "incompleteMessage",
        "id",
      ]),
    ),
  );
  return (
    <DateFieldProvider value={self}>
      <>
        <div {...merged()}>{safe.children}</div>
        <Show when={inputName() !== undefined || f() !== undefined}>
          <input
            type="date"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={inputName()}
            form={form()}
            min={minText() === "" ? undefined : minText()}
            max={maxText() === "" ? undefined : maxText()}
            step="any"
            value={self().text}
            disabled={isDisabled()}
            readonly={isReadOnly()}
            required={isRequired()}
            ref={setHidden}
          />
        </Show>
      </>
    </DateFieldProvider>
  );
}

// The field's group: `role="group"`, named by FieldLabel or the root's `aria-label`.
export function dateFieldRoot(c: Accessor<DateFieldContext>): Accessor<PartProps> {
  const own = segmentedFieldRoot(c);
  return own;
}

// The box holding the segments. A press on its empty space focuses the first empty segment, or the last.
export function dateFieldInput(c: Accessor<DateFieldContext>): Accessor<PartProps> {
  const own = segmentedFieldInput(c);
  return own;
}

export function DateFieldInput(props: DivProps) {
  const c = useContext(dateField);
  const own = dateFieldInput(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// One segment of `c.segments`: a spinbutton (contenteditable, for the phone keyboard) or an `aria-hidden` literal.
// A component that spreads this renders `segment.text` as the element's only content.
export function dateFieldSegment(
  c: Accessor<DateFieldContext>,
  segment: Accessor<KeyedSegment>,
): Accessor<PartProps> {
  const own = segmentedFieldSegment(c, segment);
  return own;
}

export type DateFieldSegmentProps = {
  // One entry of the context's `segments`: render one per entry, `for segment in c.segments`.
  segment: KeyedSegment;
} & Omit<SpanProps, "children">;

export function DateFieldSegment(props: DateFieldSegmentProps) {
  const segment = createMemo(() => props.segment);
  const c = useContext(dateField);
  const own = dateFieldSegment(c, segment);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["segment"])));
  return <span {...merged()}>{segment().text}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const DateFieldProvider = dateField;
