// Generated from src/date-range-picker/date-range-picker.rx: change that.

// Date Range Picker: two Date Fields (start and end) in one group, a button, and a Range Calendar in a Popover,
// behind one value. Base UI has none; behaviour and ARIA follow React Aria's DateRangePicker (one `group` named by
// the label, holding a start and an end field, each its own group named "Start date" / "End date", and the button;
// the popup a dialog named by the label) and the WAI-ARIA Authoring Practices "Date Picker Dialog" example for
// the popup's keyboard and focus. It is ../date-picker/date-picker.rx with a range: read that file's header for
// what the platform gives, who owns the value and the form, and how opening and closing work. What differs:
//
// VALUE. A `DateRange` (`{ start, end }`), reported when both fields are complete, and undefined while either is
// empty or incomplete. The picker holds each side while the other is still being typed, so a controlled value
// that stays null while the start is typed (or becomes null as one side is emptied) doesn't empty the other field;
// a controlled value that changes to something other than what the picker has replaces both fields. So a "Clear"
// that sets null while one side is partly typed leaves that side as typed. A range picked in the calendar of a controlled picker shows once the owner has it, as a controlled
// Calendar does; what is typed shows at once, as Date Field keeps a partial edit.
//
// A START AFTER THE END is invalid, not swapped, as in React Aria: the range is reported as typed (so the field shows
// what was typed), the group is `data-invalid`, the start input gets `rangeOrderMessage`, and the calendar shows no
// range. Picking in the calendar always gives an ordered range.
//
// FORMS. Two hidden `type="date"` inputs submit `<name>-start` and `<name>-end` (or `startName` / `endName`), as
// RangeCalendarRoot's do, each with the native `min`, `max` and `required`. Inside a FieldRoot the field's value is
// `{ start, end }` ISO strings (null until both are complete), as RangeCalendarRoot gives it, and Field reads the
// start input, whose validity also carries the end's problem (an end beyond `max`, an end that is unavailable or
// incomplete), so the field is invalid when either side is.
//
// Presets ("Last 7 days"), two months side by side and a month/year select are composition: a button that sets
// `value`, `numberOfMonths={2}` on the calendar, Calendar's selects.
import {
  Show,
  action,
  createContext,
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
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { focusElement, createKeptFocus } from "../internal/dom.ts";
import { parseDate, dateToString, isDateInRange, compareDates } from "../../src/internal/impl/date.ts";
import { createFormReset, setInputValue } from "../../src/internal/impl/field.ts";
import {
  mergeOuterProps,
  createRangeValidity,
  createFocusReturn,
  afterOtherResets,
} from "../../src/internal/impl/date-picker.ts";
import { DateFieldRoot } from "../date-field/date-field.tsx";
import { RangeCalendarRoot } from "../calendar/calendar.tsx";
import { createPopoverState } from "../internal/popover.tsx";
import { field } from "../field/context.tsx";
import {
  type DatePickerShared,
  DatePickerFieldState,
  DatePickerMonthFollower,
  datePickerGroup,
  datePickerTrigger,
  datePickerPopup,
  type DatePickerPopupProps,
  type DatePickerCalendarProps,
} from "../date-picker/date-picker.tsx";
import {
  type DivProps,
  type SpanProps,
  type ButtonProps,
  type PartProps,
  type PlainDate,
  type DateRange,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type DateRangePickerContext = DatePickerShared & {
  // The range, when both fields are complete (its start may be after its end: then it is invalid).
  value: DateRange | undefined;
  // What each field shows.
  start: PlainDate | undefined;
  end: PlainDate | undefined;
  // The start is after the end.
  reversed: boolean;
  startIncomplete: boolean;
  endIncomplete: boolean;
  // A field's date is one `isDateUnavailable` refuses.
  startUnavailable: boolean;
  endUnavailable: boolean;
  // The fields reported a value.
  typeStart: (value: PlainDate | undefined) => void;
  typeEnd: (value: PlainDate | undefined) => void;
  // The calendar completed a range.
  select: (value: DateRange) => void;
  setStartIncomplete: (incomplete: boolean) => void;
  setEndIncomplete: (incomplete: boolean) => void;
};

export const dateRangePicker = createContext<Accessor<DateRangePickerContext>>();

export type DateRangePickerRootProps = {
  // The range. `null` is controlled and empty; leaving it out lets the picker hold its own value.
  value?: DateRange | null;
  defaultValue?: DateRange;
  // Called with the range whenever both fields are complete and either changes (each digit typed into a year
  // too), or the calendar completes one; with undefined when a complete range becomes incomplete.
  onValueChange?: (value: DateRange | undefined) => void;
  open?: boolean;
  // Default: false.
  defaultOpen?: boolean;
  // Called when the popup opens or closes.
  onOpenChange?: (open: boolean) => void;
  // The earliest valid date: earlier days can't be picked, and a typed one is kept and invalid.
  min?: PlainDate;
  // The latest valid date: later days can't be picked, and a typed one is kept and invalid.
  max?: PlainDate;
  // Days that can't be picked, nor be inside a picked range. A typed one is kept and invalid.
  isDateUnavailable?: (date: PlainDate) => boolean;
  // The locale of the fields' segments and the calendar's names. Default: the browser's.
  locale?: string | string[];
  // 1 (Monday) to 7 (Sunday). Default: the locale's.
  firstDayOfWeek?: number;
  // What an empty segment starts from when stepped with the arrow keys. Default: today.
  placeholderValue?: PlainDate;
  disabled?: boolean;
  readOnly?: boolean;
  // Both dates are required.
  required?: boolean;
  // Submits the range as `<name>-start` and `<name>-end` (ISO dates), as RangeCalendarRoot does.
  name?: string;
  // The start date's name with a form. Default: `<name>-start`.
  startName?: string;
  // The end date's name with a form. Default: `<name>-end`.
  endName?: string;
  form?: string;
  // Whether completing a range in the calendar closes the popup. Default: true.
  closeOnSelect?: boolean;
  // The validation message while a field is partly filled. Default: "Enter a complete date."
  incompleteMessage?: string;
  // The validation message for a day `isDateUnavailable` refuses. Default: "This date is unavailable."
  unavailableMessage?: string;
  // The validation message for a start after the end. Default: "The end date is before the start date."
  rangeOrderMessage?: string;
  children?: JSX.Element;
};

function idRef(given: string | false | undefined): string | undefined {
  return given === false || given === "" ? undefined : given;
}

function rangeKey(start: PlainDate | undefined, end: PlainDate | undefined): string {
  return start === undefined || end === undefined ? "" : `${dateToString(start)}/${dateToString(end)}`;
}

function rangeOf(start: PlainDate | undefined, end: PlainDate | undefined): DateRange | undefined {
  return start === undefined || end === undefined ? undefined : { start: start, end: end };
}

function refused(date: PlainDate | undefined, check: ((date: PlainDate) => boolean) | undefined): boolean {
  return date !== undefined && check !== undefined && check(date);
}

export function DateRangePickerRoot(props: DateRangePickerRootProps) {
  // An owner's value equal to what the picker has (an echo of what it just reported, null while a side is
  // incomplete) is not a change from outside: the side still being typed is kept.
  const adopt = action(function* (given: string): Generator<unknown, void, any> {
    if (given === "" || rangeKey(ownerStart(), ownerEnd()) === key()) {
      return;
    }
    setSides({ start: ownerStart(), end: ownerEnd() });
  });
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that updates the
  // picker: a handler that saves holds its change until the answer lands, and the picker would be held with it.
  // `keep`: the sides take the change now. A pick in the calendar of a controlled picker waits for the owner, as a
  // controlled Calendar does; what is typed is kept at once, as Date Field keeps a partial edit.
  const change = action(function* (
    nextStart: PlainDate | undefined,
    nextEnd: PlainDate | undefined,
    keep: boolean,
  ): Generator<unknown, void, any> {
    if (keep) {
      setSides({ start: nextStart, end: nextEnd });
    }
    const nextKey = rangeKey(nextStart, nextEnd);
    if (nextKey === key()) {
      return;
    }
    if (props.onValueChange) {
      const report = props.onValueChange;
      const range = rangeOf(nextStart, nextEnd);
      onFlush(() => {
        report(range);
      });
    }
  });
  const followTo = action(function* (date: PlainDate | undefined): Generator<unknown, void, any> {
    if (date === undefined || !isDateInRange(date, low(), high())) {
      return;
    }
    const count = followCount() + 1;
    setFollowCount(count);
    setFollow(`${count}:${dateToString(date)}`);
  });
  const typeStart = action(function* (next: PlainDate | undefined): Generator<unknown, void, any> {
    change(next, end(), true);
    followTo(next);
  });
  const typeEnd = action(function* (next: PlainDate | undefined): Generator<unknown, void, any> {
    change(start(), next, true);
    followTo(next);
  });
  const select = action(function* (range: DateRange): Generator<unknown, void, any> {
    change(range.start, range.end, !isControlled());
  });
  const setStartIncomplete = action(function* (next: boolean): Generator<unknown, void, any> {
    writeStartIncomplete(next);
  });
  const setEndIncomplete = action(function* (next: boolean): Generator<unknown, void, any> {
    writeEndIncomplete(next);
  });
  const setLabelledBy = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelledBy(id);
  });
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const setStartInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeStartInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const setEndInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeEndInput(element);
  });
  // The form has put the hidden inputs back to their default attribute (none): the picker goes back to its
  // default, or to the owner's value, and Field takes it as the value it starts from.
  const reset = action(function* (): Generator<unknown, void, any> {
    afterOtherResets(applyReset);
  });
  const applyReset = action(function* (): Generator<unknown, void, any> {
    const nextStart = isControlled() ? ownerStart() : parseDate(initialStart(), undefined);
    const nextEnd = isControlled() ? ownerEnd() : parseDate(initialEnd(), undefined);
    change(nextStart, nextEnd, true);
    setInputValue(startInput(), dateToString(nextStart));
    setInputValue(endInput(), dateToString(nextEnd));
    if (f()) {
      f()!.reset(
        nextStart === undefined || nextEnd === undefined
          ? null
          : { start: dateToString(nextStart), end: dateToString(nextEnd) },
      );
    }
  });
  const f = useContext(field);
  // Temporal values are boxed (../internal/date.d.rx): a source seeded with one breaks its methods.
  // `value` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: DateRangePickerRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    [],
  );
  const given = createMemo(() => safe.value);
  const [sides, setSides] = createSignal<{ start: PlainDate | undefined; end: PlainDate | undefined }>(
    untrack(() => ({
      start: untrack(() => given()?.start ?? props.defaultValue?.start),
      end: untrack(() => given()?.end ?? props.defaultValue?.end),
    })),
  );
  const [startIncomplete, writeStartIncomplete] = createSignal<boolean>(false);
  const [endIncomplete, writeEndIncomplete] = createSignal<boolean>(false);
  const [labelledBy, writeLabelledBy] = createSignal<string | undefined>(undefined);
  const [follow, setFollow] = createSignal<string>("");
  const [followCount, setFollowCount] = createSignal<number>(0);
  const [startInput, writeStartInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const [endInput, writeEndInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const isControlled = createMemo(() => given() !== undefined);
  // A controlled value that changes replaces both sides.
  // Read through equations: an action that reads `given` directly is taken to read `props.value` uncaught
  // (UNCAUGHT_ACTION_FAILURE for an app whose value comes from a request).
  const ownerStart = createMemo(() => given()?.start);
  const ownerEnd = createMemo(() => given()?.end);
  const givenKey = createMemo(() => (isControlled() ? `=${rangeKey(ownerStart(), ownerEnd())}` : ""));
  // Read through `latest`: the actions below read the sides, and a plain read would give them the value held by an
  // app action still waiting on a prop it passes (the start typed over, in the held test).
  const start = createMemo(() => latest(() => sides().start));
  const end = createMemo(() => latest(() => sides().end));
  const key = createMemo(() => rangeKey(start(), end()));
  const current = createMemo(() => rangeOf(start(), end()));
  const isReversed = createMemo(
    () => start() !== undefined && end() !== undefined && compareDates(start(), end()) > 0,
  );
  const isDisabled = createMemo(() => (safe.disabled ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => safe.readOnly ?? false);
  // What the app supplies is read through `latest`: an equation that read a prop the app holds in an action beside
  // the picker's own state would hold that state too (an action then reads the held value, ../../.claude/skills/
  // bisque-components/references/language-notes.md, "Actions, holds and components").
  const low = createMemo(() => latest(() => props.min));
  const high = createMemo(() => latest(() => props.max));
  const loc = createMemo(() => latest(() => props.locale));
  const firstDay = createMemo(() => latest(() => props.firstDayOfWeek));
  const placeholder = createMemo(() => latest(() => props.placeholderValue));
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const closes = createMemo(() => latest(() => props.closeOnSelect) ?? true);
  const check = createMemo(() => latest(() => props.isDateUnavailable));
  const startRefused = createMemo(() => refused(start(), check()));
  const endRefused = createMemo(() => refused(end(), check()));
  const outOfRange = createMemo(
    () =>
      (start() !== undefined && !isDateInRange(start(), low(), high())) ||
      (end() !== undefined && !isDateInRange(end(), low(), high())),
  );
  const isInvalid = createMemo(
    () =>
      outOfRange() ||
      startRefused() ||
      endRefused() ||
      isReversed() ||
      startIncomplete() ||
      endIncomplete() ||
      f()?.state.valid === false,
  );
  const pickerId = createId("date-range-picker");
  const anchorName = createMemo(() => `--${pickerId}`);
  // The popup's state is the Popover family's own (DatePickerRoot says why).
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  createKeptFocus(
    createMemo(() => state().popup),
    createMemo(() => state().open),
  );
  // Forms and Field.
  const baseName = createMemo(() => props.name ?? f()?.name);
  const startName = createMemo(
    () => props.startName ?? (baseName() === undefined ? undefined : `${baseName()}-start`),
  );
  const endName = createMemo(
    () => props.endName ?? (baseName() === undefined ? undefined : `${baseName()}-end`),
  );
  const hasInputs = createMemo(
    () => startName() !== undefined || endName() !== undefined || f() !== undefined,
  );
  const startText = createMemo(() => dateToString(start()));
  const endText = createMemo(() => dateToString(end()));
  const minText = createMemo(() => (low() === undefined ? undefined : dateToString(low())));
  const maxText = createMemo(() => (high() === undefined ? undefined : dateToString(high())));
  const initialStart = createMemo(() => untrack(() => startText()));
  const initialEnd = createMemo(() => untrack(() => endText()));
  const incompleteText = createMemo(() => latest(() => props.incompleteMessage) ?? "Enter a complete date.");
  const unavailableText = createMemo(
    () => latest(() => props.unavailableMessage) ?? "This date is unavailable.",
  );
  const startMessage = createMemo(() =>
    startIncomplete()
      ? incompleteText()
      : startRefused()
        ? unavailableText()
        : isReversed()
          ? (latest(() => props.rangeOrderMessage) ?? "The end date is before the start date.")
          : "",
  );
  const endMessage = createMemo(() =>
    endIncomplete() ? incompleteText() : endRefused() ? unavailableText() : "",
  );
  createRangeValidity(
    startInput,
    endInput,
    startMessage,
    endMessage,
    createMemo(() => `${startText()}/${endText()}/${minText() ?? ""}/${maxText() ?? ""}/${isRequired()}`),
  );
  const fieldValue = createMemo(() => (key() === "" ? null : { start: startText(), end: endText() }));
  createFormReset(startInput, reset);
  const self = createMemo(() =>
    latest(() => ({
      value: current(),
      start: start(),
      end: end(),
      reversed: isReversed(),
      startIncomplete: startIncomplete(),
      endIncomplete: endIncomplete(),
      startUnavailable: startRefused(),
      endUnavailable: endRefused(),
      min: low(),
      max: high(),
      isDateUnavailable: check(),
      locale: loc(),
      firstDayOfWeek: firstDay(),
      placeholderValue: placeholder(),
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      closeOnSelect: closes(),
      open: state().open,
      popover: state(),
      invalid: isInvalid(),
      labelledBy: labelledBy(),
      anchorName: anchorName(),
      field: f(),
      follow: follow(),
      setLabelledBy: setLabelledBy,
      typeStart: typeStart,
      typeEnd: typeEnd,
      select: select,
      setStartIncomplete: setStartIncomplete,
      setEndIncomplete: setEndIncomplete,
    })),
  );
  watch(
    () => [givenKey()] as const,
    ([$0]) => {
      return adopt($0);
    },
  );
  watch(
    () => [fieldValue()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <DateRangePickerProvider value={self}>
      <>
        {props.children}
        <Show when={hasInputs()}>
          <input
            type="date"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={startName()}
            form={props.form}
            min={minText()}
            max={maxText()}
            step="any"
            value={startText()}
            disabled={isDisabled()}
            readonly={isReadOnly()}
            required={isRequired()}
            ref={setStartInput}
          />
          <input
            type="date"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={endName()}
            form={props.form}
            min={minText()}
            max={maxText()}
            step="any"
            value={endText()}
            disabled={isDisabled()}
            readonly={isReadOnly()}
            required={isRequired()}
            ref={setEndInput}
          />
        </Show>
      </>
    </DateRangePickerProvider>
  );
}

// The start field, the separator, the end field and the trigger, in one `role="group"` named by a FieldLabel,
// `aria-label` or `aria-labelledby`. It carries the Field's state, the picker's `data-invalid`, and the anchor the
// popup is placed against.
export function DateRangePickerGroup(props: DivProps) {
  const rest = omit(props, "id", "children");
  const p = useContext(dateRangePicker);
  const generatedId = createId("date-range-picker-group");
  const groupId = createMemo<string>(() => idRef(props.id) ?? generatedId);
  const labelledBy = createMemo(
    () =>
      p().field?.labelId ??
      idRef(rest["aria-labelledby"]) ??
      (rest["aria-label"] !== undefined ? groupId() : undefined),
  );
  const own = datePickerGroup(p, groupId);
  const isDisabled = createMemo(() => p().disabled);
  const withRole = createMemo(() => ({
    ...own(),
    role: "group",
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const merged = createMemo(() => latest(() => mergeProps(withRole(), rest)));
  watch(
    () => [labelledBy()] as const,
    ([$0]) => {
      return p().setLabelledBy($0);
    },
  );
  return <div {...merged()}>{props.children}</div>;
}

export type DateRangePickerFieldProps = DivProps;

// One side of the range: Date Field's root, given that side's value and the picker's options. Put a DateFieldInput
// (with its DateFieldSegments) inside. It is a group of its own, named "Start date" / "End date" (pass `aria-label`
// to translate).
function DateRangePickerSide(props: DateRangePickerFieldProps & { side: "start" | "end" }) {
  const p = useContext(dateRangePicker);
  // `children` is read only as `props.children`, below the field's provision (DatePickerGroup says why).
  const rest = omit(props, "side");
  const isStart = createMemo(() => props.side === "start");
  const own = createMemo(() => ({ "aria-label": isStart() ? "Start date" : "End date" }));
  const merged = createMemo(() => latest(() => mergeOuterProps(own(), rest)));
  // Each field of the context through an equation of its own (DatePickerGroup says why).
  const value = createMemo(() => (isStart() ? p().start : p().end) ?? null);
  const onType = createMemo(() => (isStart() ? p().typeStart : p().typeEnd));
  const onIncomplete = createMemo(() => (isStart() ? p().setStartIncomplete : p().setEndIncomplete));
  const low = createMemo(() => p().min);
  const high = createMemo(() => p().max);
  const loc = createMemo(() => p().locale);
  const placeholder = createMemo(() => p().placeholderValue);
  const isDisabled = createMemo(() => p().disabled);
  const isReadOnly = createMemo(() => p().readOnly);
  const isRequired = createMemo(() => p().required);
  // The field doesn't see the FieldRoot, so the picker gives it the Field's description and error ids and the side's
  // own invalid state (the group shows the picker's): unavailable, part of a reversed range, or the Field's verdict.
  // A date outside min/max the field marks itself; a partial one counts once the Field has validated it.
  const isInvalid = createMemo(
    () =>
      (isStart() ? p().startUnavailable : p().endUnavailable) ||
      p().reversed ||
      p().field?.state.valid === false,
  );
  const describedBy = createMemo(() => p().field?.describedBy);
  return (
    <FieldProvider value={() => undefined}>
      <DateFieldRoot
        {...merged()}
        invalid={isInvalid()}
        describedBy={describedBy()}
        value={value()}
        onValueChange={onType()}
        min={low()}
        max={high()}
        locale={loc()}
        placeholderValue={placeholder()}
        disabled={isDisabled()}
        readOnly={isReadOnly()}
        required={isRequired()}
      >
        {props.children}
        <DatePickerFieldState onIncomplete={onIncomplete()} />
      </DateFieldRoot>
    </FieldProvider>
  );
}

export function DateRangePickerStart(props: DateRangePickerFieldProps) {
  return (
    <DateRangePickerSide {...props} side="start">
      {props.children}
    </DateRangePickerSide>
  );
}

export function DateRangePickerEnd(props: DateRangePickerFieldProps) {
  return (
    <DateRangePickerSide {...props} side="end">
      {props.children}
    </DateRangePickerSide>
  );
}

// Between the fields: hidden from assistive technology, which hears "Start date" and "End date". Shows "–" unless
// given children.
export function dateRangePickerSeparator(): PartProps {
  return { "aria-hidden": "true" };
}

export function DateRangePickerSeparator(props: SpanProps) {
  const own = createMemo(() => dateRangePickerSeparator());
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <span {...merged()}>{props.children}</span>;
}

// The button that opens the popup (`popovertarget`), named "Calendar" and by the picker's label.
export function DateRangePickerTrigger(props: ButtonProps) {
  const p = useContext(dateRangePicker);
  const generatedId = createId("date-range-picker-trigger");
  const triggerId = createMemo<string>(() => idRef(props.id) ?? generatedId);
  const own = datePickerTrigger(p, triggerId);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["id"])));
  return <button {...merged()}>{props.children}</button>;
}

export type DateRangePickerPopupProps = DatePickerPopupProps;

// The popover holding the calendar: `role="dialog"`, named by the picker's label, placed under the group.
export function DateRangePickerPopup(props: DateRangePickerPopupProps) {
  const p = useContext(dateRangePicker);
  const pop = createMemo(() => p().popover);
  // Focus left on the closed popup goes back to the trigger (WebKit, after a press opened it).
  createFocusReturn(
    createMemo(() => pop().popup),
    createMemo(() => pop().trigger),
    createMemo(() => pop().open),
  );
  const own = datePickerPopup(p, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type DateRangePickerCalendarProps = {
  // Allows a range across unavailable days. Default: false.
  allowsNonContiguousRanges?: boolean;
} & DatePickerCalendarProps;

// Range Calendar's root, given the picker's range and options. Put Calendar's own parts inside. Opening the popup
// focuses the range's start, else today, and drops a range left half-chosen; completing a range closes the popup
// and focuses the trigger, unless the Root's `closeOnSelect` is false. While a range is under way, the first Escape
// cancels it and the second closes the popup.
export function DateRangePickerCalendar(props: DateRangePickerCalendarProps) {
  // Focus goes to the trigger first, so it leaves the popup before it closes, in every engine.
  const done = action(function* (range: DateRange): Generator<unknown, void, any> {
    if (!p().closeOnSelect) {
      return;
    }
    focusElement(pop().trigger);
    pop().setOpen(false);
  });
  const p = useContext(dateRangePicker);
  const pop = createMemo(() => p().popover);
  const named = createMemo(() => props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined);
  // Each field of the context through an equation of its own (DatePickerGroup says why).
  const name = createMemo(() => (named() ? undefined : p().labelledBy));
  // A reversed range is invalid and not shown.
  const value = createMemo(() => (p().reversed ? null : (p().value ?? null)));
  const onSelect = createMemo(() => p().select);
  const low = createMemo(() => p().min);
  const high = createMemo(() => p().max);
  const check = createMemo(() => p().isDateUnavailable);
  const loc = createMemo(() => p().locale);
  const firstDay = createMemo(() => p().firstDayOfWeek);
  const isDisabled = createMemo(() => p().disabled);
  const isReadOnly = createMemo(() => p().readOnly);
  const isOpen = createMemo(() => pop().open);
  const follow = createMemo(() => p().follow);
  return (
    <FieldProvider value={() => undefined}>
      <RangeCalendarRoot
        aria-labelledby={name()}
        {...props}
        value={value()}
        onValueChange={onSelect()}
        onSelectionComplete={done}
        min={low()}
        max={high()}
        isDateUnavailable={check()}
        locale={loc()}
        firstDayOfWeek={firstDay()}
        disabled={isDisabled()}
        readOnly={isReadOnly()}
        autoFocus={isOpen()}
      >
        {props.children}
        <DatePickerMonthFollower follow={follow()} />
      </RangeCalendarRoot>
    </FieldProvider>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const DateRangePickerProvider = dateRangePicker;
const FieldProvider = field;
