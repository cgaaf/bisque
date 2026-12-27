// Generated from src/time-range-picker/time-range-picker.rx: change that.

// Time Range Picker: a start and an end time, each a Time Picker (../time-picker/time-picker.rx), in one labelled
// `role="group"`. Base UI has none; React Aria's TimeField docs compose a range from two fields the same way. It is a
// composition: TimeRangePickerStart and TimeRangePickerEnd are TimePickerRoots, controlled by this root, so inside
// each go the Time Picker's parts (TimePickerField with TimeField's segments, TimePickerTrigger, TimePickerPopup and
// its columns or interval list). Each side has its own popup: two pickers with nothing new is smaller than one popup
// with two sets of columns, and each popup sits under the field it fills.
//
// THE RANGE. The value is `{ start, end }`, either missing while it is being chosen, and every change of either is
// reported. An end before the start is invalid, not swapped: the end's field takes the start as its `min` and the
// start's field the end as its `max`, so the out-of-order field is `data-invalid` and options that would put the end
// before the start are disabled in the end's popup (and the reverse in the start's); the group is `data-invalid` and
// the start's hidden input carries `rangeOrderMessage`. With `allowOvernight` the end may be earlier than the start,
// a range across midnight (22:00–06:00); then nothing ties the two together. Default: false.
//
// FORMS AND FIELD. The root owns both, as Date Range Picker's does: two hidden `type="time"` inputs submit
// `<name>-start` and `<name>-end` (or `startName` / `endName`), as Range Calendar does, each with the native `min`,
// `max` and `required`. The sides' fields render none and don't register with a FieldRoot (two controls can't be one
// Field's control). Inside a FieldRoot the group is labelled by its FieldLabel, the Field's value is `{ start, end }`
// form strings (null until both are there), and Field reads the start input, whose validity also carries the end's
// problem (createTimeRangeValidity: incomplete, out of order, the end's native range), so the Field is invalid when
// either side is. Each side's segments get the Field's description and error ids and that side's invalid state
// through TimePickerRoot's `describedBy` / `invalid`. A form reset puts `defaultValue` back and Field starts again
// from it (not dirty).
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  createStore,
  latest,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import {
  parseTime,
  isSameTime,
  compareTimes,
  timeToString,
  isTimeInRange,
} from "../../src/internal/impl/date.ts";
import {
  createLateFormReset,
  createTimeRangeValidity,
  rangeFieldValue,
} from "../../src/internal/impl/time-picker.ts";
import { setInputValue } from "../../src/internal/impl/field.ts";
import { TimePickerRoot } from "../time-picker/time-picker.tsx";
import { field, fieldGroupProps } from "../field/context.tsx";
import {
  type DivProps,
  type SpanProps,
  type PlainTime,
  type TimeGranularity,
  type TimeRange,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type TimeRangePickerContext = {
  start: PlainTime | undefined;
  end: PlainTime | undefined;
  // The range is invalid: out of order (unless `allowOvernight`), outside min/max, partly typed, or by its Field.
  invalid: boolean;
  // Each side's invalid state, and the Field's description ids, for that side's segments.
  startInvalid: boolean;
  endInvalid: boolean;
  describedBy: string | undefined;
  setStartIncomplete: (incomplete: boolean) => void;
  setEndIncomplete: (incomplete: boolean) => void;
  // The bounds each side's field and popup take: the root's, narrowed by the other side unless overnight.
  startMax: PlainTime | undefined;
  endMin: PlainTime | undefined;
  min: PlainTime | undefined;
  max: PlainTime | undefined;
  locale: string | string[] | undefined;
  granularity: TimeGranularity | undefined;
  hourCycle: 12 | 24 | undefined;
  minuteStep: number | undefined;
  secondStep: number | undefined;
  placeholderValue: PlainTime | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  startName: string | undefined;
  endName: string | undefined;
  form: string | undefined;
  setStart: (time: PlainTime | undefined) => void;
  setEnd: (time: PlainTime | undefined) => void;
};

export const timeRangePicker = createContext<Accessor<TimeRangePickerContext>>();

export type TimeRangePickerRootProps = {
  // The range. `null` is controlled and empty; leaving it out lets the picker hold its own.
  value?: TimeRange | null;
  defaultValue?: TimeRange;
  // Called with the whole range whenever either end changes (undefined while that end is empty or incomplete).
  onValueChange?: (value: TimeRange) => void;
  // Whether the end may be earlier than the start, a range across midnight. Default: false.
  allowOvernight?: boolean;
  // The earliest valid time, for both ends.
  min?: PlainTime;
  // The latest valid time, for both ends.
  max?: PlainTime;
  locale?: string | string[];
  // Default: "minute".
  granularity?: TimeGranularity;
  hourCycle?: 12 | 24;
  // Minutes between the minute columns' options. Default: 1.
  minuteStep?: number;
  secondStep?: number;
  placeholderValue?: PlainTime;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // Submits the range as `<name>-start` and `<name>-end`. Taken from an enclosing FieldRoot when not given.
  name?: string;
  // The start time's name with a form. Default: `<name>-start`.
  startName?: string;
  // The end time's name with a form. Default: `<name>-end`.
  endName?: string;
  form?: string;
  // The validation message while a side is partly filled. Default: "Enter a complete time."
  incompleteMessage?: string;
  // The validation message for an end before the start. Default: "The end time is before the start time."
  rangeOrderMessage?: string;
} & Omit<DivProps, "defaultValue" | "onChange">;

// A time as text that compares with `==`: "" for none.
function timeKey(time: PlainTime | undefined): string {
  return time === undefined ? "" : time.toString();
}

// The group, `role="group"`: label it with `aria-label`, `aria-labelledby` or an enclosing FieldLabel.
export function TimeRangePickerRoot(props: TimeRangePickerRootProps) {
  const setStartIncomplete = action(function* (next: boolean): Generator<unknown, void, any> {
    writeStartIncomplete(next);
  });
  const setEndIncomplete = action(function* (next: boolean): Generator<unknown, void, any> {
    writeEndIncomplete(next);
  });
  // The owner's handler is called in a change of its own (see TimePickerRoot).
  const notify = action(function* (next: TimeRange): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const setStart = action(function* (time: PlainTime | undefined): Generator<unknown, void, any> {
    const shown = latest(() => start());
    if (isSameTime(time, shown)) {
      return;
    }
    const other = latest(() => end());
    setHeld((draft) => {
      draft.start = time;
    });
    notify({ start: time, end: other });
  });
  const setEnd = action(function* (time: PlainTime | undefined): Generator<unknown, void, any> {
    const shown = latest(() => end());
    if (isSameTime(time, shown)) {
      return;
    }
    const other = latest(() => start());
    setHeld((draft) => {
      draft.end = time;
    });
    notify({ start: other, end: time });
  });
  const setStartInput = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    writeStartInput(input);
    if (f()) {
      f()!.setInput(input);
    }
  });
  const setEndInput = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    writeEndInput(input);
  });
  // The pickers are controlled by this root, so their own resets keep its range: the root puts its default back
  // (or the owner's range), writes the inputs the form emptied, and gives Field the value it starts from.
  const reset = action(function* (): Generator<unknown, void, any> {
    const nextStart = controlled() ? start() : initialStart();
    const nextEnd = controlled() ? end() : initialEnd();
    if (!controlled() && !(isSameTime(initialStart(), held.start) && isSameTime(initialEnd(), held.end))) {
      setHeld(() => ({ start: initialStart(), end: initialEnd() }));
      notify({ start: initialStart(), end: initialEnd() });
    }
    setInputValue(startInput(), timeToString(nextStart, unit()));
    setInputValue(endInput(), timeToString(nextEnd, unit()));
    if (f()) {
      f()!.reset(rangeFieldValue(timeToString(nextStart, unit()), timeToString(nextEnd, unit())));
    }
  });
  const setElement = action(function* (div: HTMLElement): Generator<unknown, void, any> {
    writeElement(div);
  });
  const f = useContext(field);
  // Boxed: a source seeded with a Temporal value breaks it (../internal/date.d.rx).
  const [held, setHeld] = createStore(
    untrack(() => ({
      start: untrack(() => props.defaultValue?.start),
      end: untrack(() => props.defaultValue?.end),
    })),
  );
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const initialStart = createMemo(() => untrack(() => props.defaultValue?.start));
  const initialEnd = createMemo(() => untrack(() => props.defaultValue?.end));
  const safe: TimeRangePickerRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    ["disabled", "readOnly"],
  );
  const givenValue = createMemo(() => safe.value);
  const controlled = createMemo(() => givenValue() !== undefined);
  // Kept as text and parsed back only when it changes (see TimePickerRoot).
  const start = createMemo(() =>
    parseTime(
      timeKey(
        givenValue() === undefined ? held.start : givenValue() === null ? undefined : givenValue()!.start,
      ),
    ),
  );
  const end = createMemo(() =>
    parseTime(
      timeKey(givenValue() === undefined ? held.end : givenValue() === null ? undefined : givenValue()!.end),
    ),
  );
  const overnight = createMemo(() => latest(() => props.allowOvernight) ?? false);
  const minTime = createMemo(() => parseTime(timeKey(latest(() => props.min))));
  const maxTime = createMemo(() => parseTime(timeKey(latest(() => props.max))));
  const reversed = createMemo(
    () => !overnight() && start() !== undefined && end() !== undefined && compareTimes(end(), start()) < 0,
  );
  const [startIncomplete, writeStartIncomplete] = createSignal<boolean>(false);
  const [endIncomplete, writeEndIncomplete] = createSignal<boolean>(false);
  const outOfRange = createMemo(
    () =>
      (start() !== undefined && !isTimeInRange(start(), minTime(), maxTime())) ||
      (end() !== undefined && !isTimeInRange(end(), minTime(), maxTime())),
  );
  const fieldInvalid = createMemo(() => f()?.state.valid === false);
  const invalid = createMemo(
    () => reversed() || outOfRange() || startIncomplete() || endIncomplete() || fieldInvalid(),
  );
  const startInvalid = createMemo(() => reversed() || startIncomplete() || fieldInvalid());
  const endInvalid = createMemo(() => reversed() || endIncomplete() || fieldInvalid());
  const describedBy = createMemo(() => f()?.describedBy);
  // The end can't be before the start, nor the start after the end: the later (earlier) of the bound and the other side.
  const endMin = createMemo(() =>
    !overnight() && start() !== undefined && (minTime() === undefined || compareTimes(start(), minTime()) > 0)
      ? start()
      : minTime(),
  );
  const startMax = createMemo(() =>
    !overnight() && end() !== undefined && (maxTime() === undefined || compareTimes(end(), maxTime()) < 0)
      ? end()
      : maxTime(),
  );
  const isDisabled = createMemo(() => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false));
  const inputName = createMemo(() => latest(() => props.name) ?? f()?.name);
  const startName = createMemo(
    () => latest(() => props.startName) ?? (inputName() === undefined ? undefined : `${inputName()}-start`),
  );
  const endName = createMemo(
    () => latest(() => props.endName) ?? (inputName() === undefined ? undefined : `${inputName()}-end`),
  );
  // Forms and Field: the root owns both, as Date Range Picker's does. Two hidden time inputs submit the sides, with
  // the native `min`, `max` and `required`; Field reads the start input, whose validity also carries the end's.
  const hasInputs = createMemo(
    () => startName() !== undefined || endName() !== undefined || f() !== undefined,
  );
  const granularity = createMemo(() => latest(() => props.granularity));
  const unit = createMemo(() => granularity() ?? "minute");
  const startText = createMemo(() => timeToString(start(), unit()));
  const endText = createMemo(() => timeToString(end(), unit()));
  const minText = createMemo(() => (minTime() === undefined ? undefined : timeToString(minTime(), unit())));
  const maxText = createMemo(() => (maxTime() === undefined ? undefined : timeToString(maxTime(), unit())));
  const [startInput, writeStartInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const [endInput, writeEndInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const incompleteText = createMemo(() => latest(() => props.incompleteMessage) ?? "Enter a complete time.");
  const startMessage = createMemo(() =>
    startIncomplete()
      ? incompleteText()
      : reversed()
        ? (latest(() => props.rangeOrderMessage) ?? "The end time is before the start time.")
        : "",
  );
  const endMessage = createMemo(() => (endIncomplete() ? incompleteText() : ""));
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  createTimeRangeValidity(
    startInput,
    endInput,
    startMessage,
    endMessage,
    createMemo(() => `${startText()}/${endText()}/${minText() ?? ""}/${maxText() ?? ""}/${isRequired()}`),
  );
  // The Field's value: `{ start, end }` form strings, null until both are there.
  const fieldValue = createMemo(() => rangeFieldValue(startText(), endText()));
  const formId = createMemo(() => latest(() => props.form));
  createLateFormReset(element, formId, reset);
  // Every prop read into an equation of its own, so that the provision is rebuilt only when a value changes.
  const locale = createMemo(() => latest(() => props.locale));
  const hourCycle = createMemo(() => latest(() => props.hourCycle));
  const minuteStep = createMemo(() => latest(() => props.minuteStep));
  const secondStep = createMemo(() => latest(() => props.secondStep));
  const placeholder = createMemo(() => parseTime(timeKey(latest(() => props.placeholderValue))));
  const isReadOnly = createMemo(() => latest(() => safe.readOnly) ?? false);
  const inField = fieldGroupProps(f);
  const own = createMemo(() =>
    mergeProps(inField(), {
      role: "group",
      "aria-disabled": isDisabled() ? "true" : undefined,
      "aria-invalid": invalid() ? "true" : undefined,
      "data-disabled": isDisabled() ? "" : undefined,
      "data-invalid": invalid() ? "" : undefined,
      ref: setElement,
    }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "allowOvernight",
        "min",
        "max",
        "locale",
        "granularity",
        "hourCycle",
        "minuteStep",
        "secondStep",
        "placeholderValue",
        "disabled",
        "readOnly",
        "required",
        "name",
        "startName",
        "endName",
        "form",
        "incompleteMessage",
        "rangeOrderMessage",
      ]),
    ),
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
    <TimeRangePickerProvider
      value={createMemo(() =>
        latest(() => ({
          start: start(),
          end: end(),
          invalid: invalid(),
          startInvalid: startInvalid(),
          endInvalid: endInvalid(),
          describedBy: describedBy(),
          setStartIncomplete: setStartIncomplete,
          setEndIncomplete: setEndIncomplete,
          startMax: startMax(),
          endMin: endMin(),
          min: minTime(),
          max: maxTime(),
          locale: locale(),
          granularity: granularity(),
          hourCycle: hourCycle(),
          minuteStep: minuteStep(),
          secondStep: secondStep(),
          placeholderValue: placeholder(),
          disabled: isDisabled(),
          readOnly: isReadOnly(),
          required: isRequired(),
          startName: startName(),
          endName: endName(),
          form: formId(),
          setStart: setStart,
          setEnd: setEnd,
        })),
      )}
    >
      <>
        <div {...merged()}>{safe.children}</div>
        <Show when={hasInputs()}>
          <input
            type="time"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={startName()}
            form={formId()}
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
            type="time"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={endName()}
            form={formId()}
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
    </TimeRangePickerProvider>
  );
}

// The two fields don't register with a FieldRoot around the range (see the header): the group is what it labels. Each
// side is wrapped, since a provision in the root would also answer the root's own `use field`, and the root's
// children are instantiated before it provides.
function WithoutField(props: { children: JSX.Element }) {
  return <FieldProvider value={() => undefined}>{<>{props.children}</>}</FieldProvider>;
}

export type TimeRangePickerSideProps = {
  // Whether this side's popup is open.
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
};

// The start: a TimePickerRoot for the range's start, bounded by the end. Its parts go inside.
export function TimeRangePickerStart(props: TimeRangePickerSideProps) {
  const r = useContext(timeRangePicker);
  const startInvalid = createMemo(() => r().startInvalid);
  const describedBy = createMemo(() => r().describedBy);
  return (
    <WithoutField>
      <TimePickerRoot
        value={r().start ?? null}
        onValueChange={r().setStart}
        min={r().min}
        max={r().startMax}
        locale={r().locale}
        granularity={r().granularity}
        hourCycle={r().hourCycle}
        minuteStep={r().minuteStep}
        secondStep={r().secondStep}
        placeholderValue={r().placeholderValue}
        disabled={r().disabled}
        readOnly={r().readOnly}
        required={r().required}
        invalid={startInvalid()}
        describedBy={describedBy()}
        onIncompleteChange={r().setStartIncomplete}
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={props.onOpenChange}
      >
        {props.children}
      </TimePickerRoot>
    </WithoutField>
  );
}

// The end: a TimePickerRoot for the range's end, bounded by the start (unless `allowOvernight`). Its parts go inside.
export function TimeRangePickerEnd(props: TimeRangePickerSideProps) {
  const r = useContext(timeRangePicker);
  const endInvalid = createMemo(() => r().endInvalid);
  const describedBy = createMemo(() => r().describedBy);
  return (
    <WithoutField>
      <TimePickerRoot
        value={r().end ?? null}
        onValueChange={r().setEnd}
        min={r().endMin}
        max={r().max}
        locale={r().locale}
        granularity={r().granularity}
        hourCycle={r().hourCycle}
        minuteStep={r().minuteStep}
        secondStep={r().secondStep}
        placeholderValue={r().placeholderValue}
        disabled={r().disabled}
        readOnly={r().readOnly}
        required={r().required}
        invalid={endInvalid()}
        describedBy={describedBy()}
        onIncompleteChange={r().setEndIncomplete}
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={props.onOpenChange}
      >
        {props.children}
      </TimePickerRoot>
    </WithoutField>
  );
}

// Between the two sides (its text is yours: "–", "to"): hidden from assistive technology, which hears each field's
// own name.
export function TimeRangePickerSeparator(props: SpanProps) {
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true" }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const TimeRangePickerProvider = timeRangePicker;
const FieldProvider = field;
