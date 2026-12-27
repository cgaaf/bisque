// Generated from src/time-picker/time-picker.rx: change that.

// Time Picker: a Time Field, a trigger button and a popup of time options, behind one `Temporal.PlainTime` value.
// Base UI has none, and no headless library ships a canonical one (React Aria and Ark stop at TimeField; Kobalte's
// and MUI's pickers are the models). It is a composition of tested parts, not new behaviour:
// - the field is TimeFieldRoot (../time-field/time-field.rx), controlled by the picker: TimePickerField wraps it with
//   the root's shared props, and the segments inside are TimeField's own parts (TimeFieldInput, TimeFieldSegment);
// - the popup is the Popover family's native `popover="auto"` and anchor positioning (../internal/popover.rx, the
//   state every anchored popup here shares), with `role="dialog"`: it holds several listboxes, so it isn't one;
// - each column is a ListboxRoot (../listbox/listbox.rx): roving focus, typeahead, single selection.
//
// THE POPUP: COLUMNS, OR ONE LIST. The default parts are columns: TimePickerHours, TimePickerMinutes (every
// `minuteStep`), TimePickerSeconds (only when `granularity="second"`) and TimePickerDayPeriod (only in a 12-hour
// locale or with `hourCycle={12}`), each a listbox. Put all four in the popup and the ones the locale and granularity
// don't use render nothing. TimePickerOptions is the other design, one listbox of whole times every `interval`
// minutes (09:00, 09:30 …), which is what scheduling UIs use; it reads the same root.
//
// THE VALUE. It is committed as the user goes; there is no "OK" button. A choice in a column replaces that unit of
// the time (the rest come from the value, else `placeholderValue`, else the time the popup opened at) and is clamped
// into [min, max], so choosing an hour never lands on a minute it doesn't allow. A choice in the one-list variant is
// the whole time. Typing in the field moves the columns' selection, since both show the one value. The step shapes
// the lists, not the value: 09:07 typed with a `minuteStep` of 15 is valid, and selects no minute. Options outside
// [min, max] are disabled, not hidden: an hour only when the whole hour is outside, a minute when the whole minute of
// the value's hour is. A time outside [min, max] typed in the field is kept and marks it invalid, as in Time Field.
//
// OPENING AND CLOSING. Opening scrolls every column to its selected option (else the one nearest the value's unit,
// else the current time rounded to the step), makes it the column's Tab stop and focuses the first column's. Up and
// Down, Home and End and typeahead move within a column; Left and Right (mirrored in a right-to-left popup, by its
// computed `direction`), or Tab, move between columns. Space or a click chooses and keeps the popup open (a time
// is several choices); Enter chooses and closes it. In the one-list
// variant any choice closes it. Escape and a press outside close it too (the browser's light dismiss), as does focus
// leaving the popup. Focus goes back to the trigger when it closes from the keyboard. Nothing opens while the picker
// is disabled or read-only: the trigger is a disabled button.
//
// FORMS. The field's own hidden `<input type="time">` is the only one, named by the root's `name` (or an enclosing
// FieldRoot's): it submits `13:45`, or `13:45:00` down to seconds, and carries the native `min`, `max` and `required`
// checks Field reads. The popup provides no Field to its listboxes, so they render no inputs of their own and don't
// register with a FieldRoot around the picker. A form reset puts the root's `defaultValue` back.
//
// Why not `<input type="time">` and its own picker: Time Field's header has what was measured (the locale and hour
// cycle are the browser's, partial input can't be read, `step` doesn't take the minutes away, Firefox can't style its
// segments). Its native popup is the browser's own, different in each engine, and can't be styled at all (not
// measured here beyond that). So the popup is the library's.
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createProjection,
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
import { now, parseTime, isSameTime, timeToString, clampTime } from "../../src/internal/impl/date.ts";
import {
  isTwelveHour,
  columnOptions,
  columnValue,
  columnTarget,
  chooseInColumn,
  intervalOptions,
  intervalTarget,
  createTimeOptionWindow,
  focusColumns,
  createTimeGridNavigation,
  focusAdjacentColumn,
  focusLeft,
  chosenOption,
  createLateFormReset,
  openingTime,
} from "../../src/internal/impl/time-picker.ts";
import { createOnShow } from "../../src/internal/impl/listbox.ts";
import { focusElement } from "../internal/dom.ts";
import {
  createPopoverState,
  popoverTriggerProps,
  popoverPopupProps,
  type PopoverState,
} from "../internal/popover.tsx";
import { TimeFieldRoot, timeField } from "../time-field/time-field.tsx";
import { ListboxRoot, ListboxItem } from "../listbox/listbox.tsx";
import { field } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type PartProps,
  type PlacementProps,
  type PlainTime,
  type TimeGranularity,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// A column of the popup.
export type TimePickerUnit = "hour" | "minute" | "second" | "dayPeriod";

export type TimePickerContext = PopoverState & {
  // The popup's state alone (../internal/popover.rx), for the trigger's and popup's props: it changes less often.
  popover: PopoverState;
  // The time chosen; undefined while there is none (or the field is incomplete).
  value: PlainTime | undefined;
  // What a choice in a column starts from: the value, else `placeholderValue`, else the time the popup opened at.
  basis: PlainTime;
  locale: string | string[] | undefined;
  granularity: TimeGranularity;
  hourCycle: 12 | 24 | undefined;
  // The hours are 1–12 with a day period (the locale's, or `hourCycle={12}`).
  twelveHour: boolean;
  minuteStep: number;
  secondStep: number;
  min: PlainTime | undefined;
  max: PlainTime | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
  // A composition's invalid state and description ids for the field, when it gives them.
  invalid: boolean | undefined;
  describedBy: string | undefined;
  // Reports whether the field is partly filled to a composition that asked (`onIncompleteChange`).
  reportIncomplete: (incomplete: boolean) => void;
  placeholderValue: PlainTime | undefined;
  // Sets the value (the field reports a complete time, or undefined).
  setValue: (value: PlainTime | undefined) => void;
  // A choice in a column: that unit of the time, as the column's option value.
  choose: (unit: TimePickerUnit, value: string) => void;
  // A choice of a whole time, as its form string (`09:30`).
  chooseTime: (text: string) => void;
  // Closes the popup and gives focus back to the trigger.
  close: () => void;
  focusTrigger: () => void;
};

export const timePicker = createContext<Accessor<TimePickerContext>>();

type TimePickerUnits = { minute: boolean; second: boolean; dayPeriod: boolean };

const timePickerUnits = createContext<Accessor<TimePickerUnits>>(() => ({
  minute: true,
  second: false,
  dayPeriod: false,
}));

// A time as text that compares with `==`: "" for none.
function timeKey(time: PlainTime | undefined): string {
  return time === undefined ? "" : time.toString();
}

export type TimePickerRootProps = {
  // The time. `null` is controlled and empty; leaving it out lets the picker hold its own value.
  value?: PlainTime | null;
  defaultValue?: PlainTime;
  // Called with the time when it changes: from the popup, or when every segment of the field is filled; with
  // undefined when the field becomes incomplete.
  onValueChange?: (value: PlainTime | undefined) => void;
  // Whether the popup is open. A press outside and Escape can't be refused: a controlled popup kept open is shown again.
  // While the picker is disabled or read-only the trigger can't open it, but an `open` (or `defaultOpen`) the app
  // passes is still the app's.
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // The earliest valid time. Earlier options are disabled; an earlier time typed in the field marks it invalid.
  min?: PlainTime;
  // The latest valid time. Later options are disabled; a later time typed in the field marks it invalid.
  max?: PlainTime;
  // The locale of the field's segments and the options' text, digits, day periods and hour cycle. Default: the browser's.
  locale?: string | string[];
  // The smallest unit: "hour", "minute" or "second". Default: "minute".
  granularity?: TimeGranularity;
  // 12 or 24 overrides the locale's hour cycle.
  hourCycle?: 12 | 24;
  // Minutes between the minute column's options. It shapes the list, not the value. Default: 1.
  minuteStep?: number;
  // Seconds between the second column's options. Default: 1.
  secondStep?: number;
  // What a choice in a column, or a stepped empty segment, starts from while there is no value. Default: the time the
  // popup opened at (for the field: midnight).
  placeholderValue?: PlainTime;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // Submits the time (`13:45`, `13:45:00` down to seconds) with a form, from the field's hidden input.
  name?: string;
  form?: string;
  // For a composition that keeps the Field to itself (Time Range Picker): marks the field and its segments invalid,
  // and gives each segment's `aria-describedby`. Given, they win over an enclosing FieldRoot's.
  invalid?: boolean;
  describedBy?: string;
  // For a composition: called with whether the field is partly filled, whenever that changes.
  onIncompleteChange?: (incomplete: boolean) => void;
  children?: JSX.Element;
};

export function TimePickerRoot(props: TimePickerRootProps) {
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  // The owner's handler is called in a change of its own: one that saves holds its change until the answer lands,
  // and the picker's own state would be held with it.
  const notify = action(function* (next: PlainTime | undefined): Generator<unknown, void, any> {
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const commit = action(function* (next: PlainTime | undefined): Generator<unknown, void, any> {
    const shown = latest(() => current());
    if (isSameTime(next, shown)) {
      return;
    }
    setHeld({ time: next });
    notify(next);
  });
  const setValue = action(function* (next: PlainTime | undefined): Generator<unknown, void, any> {
    commit(next);
  });
  const choose = action(function* (unit: TimePickerUnit, value: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    // From the time the user sees: an app whose value prop a loading question reads holds that prop until the
    // answer lands, and a choice in the next column must start from this one.
    const from = latest(() => basis());
    const next = chooseInColumn(from, unit, value, granularity(), minTime(), maxTime());
    if (next !== undefined) {
      commit(next);
    }
  });
  const chooseTime = action(function* (text: string): Generator<unknown, void, any> {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const next = parseTime(text);
    if (next !== undefined) {
      commit(next);
    }
  });
  const focusTrigger = action(function* (): Generator<unknown, void, any> {
    focusElement(state().trigger);
  });
  // Focus leaves the popup before it closes, so it lands on the trigger in every engine.
  const close = action(function* (): Generator<unknown, void, any> {
    focusElement(state().trigger);
    state().setOpen(false);
  });
  const shown = action(function* (): Generator<unknown, void, any> {
    // Clamped, so that a time of day outside min and max opens on the nearest allowed time, not on columns of
    // disabled options.
    setOpened({
      time: clampTime(openingTime(granularity(), minuteStep(), secondStep()), minTime(), maxTime()),
    });
    focusColumns(state().popup);
  });
  // The field is controlled by the picker, so its own reset keeps the picker's value: the picker puts its default back.
  // Inside a FieldRoot, Field ends up with the default as the value it starts from, so the Field isn't dirty after a
  // reset (time-picker.browser.test.ts checks it).
  const reset = action(function* (): Generator<unknown, void, any> {
    if (givenValue() === undefined && !isSameTime(initial(), held().time)) {
      setHeld({ time: initial() });
      notify(initial());
    }
  });
  const reportIncomplete = action(function* (incomplete: boolean): Generator<unknown, void, any> {
    if (props.onIncompleteChange) {
      const report = props.onIncompleteChange;
      onFlush(() => {
        report(incomplete);
      });
    }
  });
  const f = useContext(field);
  // Boxed: a source seeded with a Temporal value breaks it (../internal/date.d.rx).
  const [held, setHeld] = createSignal(untrack(() => ({ time: untrack(() => props.defaultValue) })));
  // The time the popup last opened at: what the columns open on and start from while there is no value.
  const [opened, setOpened] = createSignal<{ time: PlainTime | undefined }>({ time: undefined });
  // What a form reset puts back.
  const initial = createMemo(() => untrack(() => props.defaultValue));
  // `value` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: TimePickerRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    ["disabled", "readOnly"],
  );
  const givenValue = createMemo(() => safe.value);
  const given = createMemo(() =>
    givenValue() === undefined ? held().time : givenValue() === null ? undefined : givenValue()!,
  );
  // Each Temporal value is kept as its text and parsed back only when the text changes: an app that parses its value
  // on every render (`value={parseTime(saved)}`) passes a new object each time, and every equation below would re-run
  // with equal content.
  const current = createMemo(() => parseTime(timeKey(given())));
  const isDisabled = createMemo(() => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => latest(() => safe.readOnly) ?? false);
  const granularity = createMemo(() => latest(() => props.granularity) ?? "minute");
  const locale = createMemo(() => latest(() => props.locale));
  const hourCycle = createMemo(() => latest(() => props.hourCycle));
  const minTime = createMemo(() => parseTime(timeKey(latest(() => props.min))));
  const maxTime = createMemo(() => parseTime(timeKey(latest(() => props.max))));
  const placeholder = createMemo(() => parseTime(timeKey(latest(() => props.placeholderValue))));
  const basis = createMemo(
    () => parseTime(timeKey(current() ?? placeholder() ?? opened().time)) ?? now(undefined, granularity()),
  );
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  createTimeGridNavigation(createMemo(() => state().popup));
  createOnShow(
    createMemo(() => state().popup),
    shown,
  );
  const formId = createMemo(() => latest(() => props.form));
  createLateFormReset(
    createMemo(() => state().trigger),
    formId,
    reset,
  );
  // Every prop read into an equation of its own, so that the provision is rebuilt only when a value changes.
  const twelveHour = createMemo(() => isTwelveHour(locale(), hourCycle()));
  const minuteStep = createMemo(() => latest(() => props.minuteStep) ?? 1);
  const secondStep = createMemo(() => latest(() => props.secondStep) ?? 1);
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const inputName = createMemo(() => latest(() => props.name));
  const givenInvalid = createMemo(() => latest(() => props.invalid));
  const givenDescribedBy = createMemo(() => latest(() => props.describedBy));
  const self = createMemo(() =>
    latest(() => ({
      ...state(),
      popover: state(),
      value: current(),
      basis: basis(),
      locale: locale(),
      granularity: granularity(),
      hourCycle: hourCycle(),
      twelveHour: twelveHour(),
      minuteStep: minuteStep(),
      secondStep: secondStep(),
      min: minTime(),
      max: maxTime(),
      disabled: isDisabled(),
      readOnly: isReadOnly(),
      required: isRequired(),
      name: inputName(),
      form: formId(),
      invalid: givenInvalid(),
      describedBy: givenDescribedBy(),
      reportIncomplete: reportIncomplete,
      placeholderValue: placeholder(),
      setValue: setValue,
      choose: choose,
      chooseTime: chooseTime,
      close: close,
      focusTrigger: focusTrigger,
    })),
  );
  // Which columns render, in a context of their own: read from the main one, a column's `if` was re-created
  // whenever that context changed while an app's change was in flight (a save that disables the picker).
  const showMinutes = createMemo(() => (props.granularity ?? "minute") !== "hour");
  const showSeconds = createMemo(() => props.granularity === "second");
  const showDayPeriod = createMemo(() => isTwelveHour(props.locale, props.hourCycle));
  return (
    <TimePickerProvider value={self}>
      <TimePickerUnitsProvider
        value={createMemo(() => ({
          minute: showMinutes(),
          second: showSeconds(),
          dayPeriod: showDayPeriod(),
        }))}
      >
        {<>{props.children}</>}
      </TimePickerUnitsProvider>
    </TimePickerProvider>
  );
}

// What the field takes beyond what the root shares with it (value, bounds, locale, name and the rest).
export type TimePickerFieldProps = {
  // An empty segment's `aria-valuetext`, in the app's language. Default: "Empty".
  emptyText?: string;
  // The validation message while some segments are filled and others not. Default: "Enter a complete time."
  incompleteMessage?: string;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;

// The field: TimeFieldRoot, given the picker's value and shared props. Inside it go TimeField's own parts
// (TimeFieldInput, and a TimeFieldSegment per entry of `use timeField`'s `segments`), and usually the trigger. Label
// it with `aria-label`, `aria-labelledby` or an enclosing FieldLabel, as a Time Field.
export function TimePickerField(props: TimePickerFieldProps) {
  const c = useContext(timePicker);
  // Each field read on its own: the context object is rebuilt whenever any of it changes (the popup's placement
  // while it is open, too), and a prop read straight from it would re-run the field's equations each time.
  const value = createMemo(() => c().value ?? null);
  const setValue = createMemo(() => c().setValue);
  const min = createMemo(() => c().min);
  const max = createMemo(() => c().max);
  const locale = createMemo(() => c().locale);
  const granularity = createMemo(() => c().granularity);
  const hourCycle = createMemo(() => c().hourCycle);
  const placeholderValue = createMemo(() => c().placeholderValue);
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  const required = createMemo(() => c().required);
  const name = createMemo(() => c().name);
  const form = createMemo(() => c().form);
  const invalid = createMemo(() => c().invalid);
  const describedBy = createMemo(() => c().describedBy);
  const reportIncomplete = createMemo(() => c().reportIncomplete);
  return (
    <TimeFieldRoot
      {...props}
      value={value()}
      onValueChange={setValue()}
      min={min()}
      max={max()}
      locale={locale()}
      granularity={granularity()}
      hourCycle={hourCycle()}
      placeholderValue={placeholderValue()}
      disabled={disabled()}
      readOnly={readOnly()}
      required={required()}
      name={name()}
      form={form()}
      invalid={invalid()}
      describedBy={describedBy()}
    >
      {props.children}
      <IncompleteReport onChange={reportIncomplete()} />
    </TimeFieldRoot>
  );
}

// Inside the field: tells the picker whether the field is partly filled.
function IncompleteReport(props: { onChange: (incomplete: boolean) => void }) {
  const report = action(function* (incomplete: boolean): Generator<unknown, void, any> {
    props.onChange(incomplete);
  });
  const c = useContext(timeField);
  watch(
    () => [c().incomplete] as const,
    ([$0]) => {
      return report($0);
    },
  );
  return <>{""}</>;
}

// Spread on a <button>: `popovertarget` opens and closes the popup (it only works on a button). It is disabled while
// the picker is disabled or read-only. Its default name is "Choose time"; an icon button keeps it, or pass `aria-label`.
export function timePickerTrigger(c: Accessor<TimePickerContext>): Accessor<PartProps> {
  const p = createMemo(() => c().popover);
  const base = popoverTriggerProps(p);
  const disabled = createMemo(() => c().disabled);
  const readOnly = createMemo(() => c().readOnly);
  const own = createMemo(() =>
    latest(() => ({
      ...base(),
      "aria-haspopup": "dialog",
      "aria-label": "Choose time",
      disabled: disabled() || readOnly(),
      "data-disabled": disabled() ? "" : undefined,
      "data-readonly": readOnly() ? "" : undefined,
    })),
  );
  return own;
}

export function TimePickerTrigger(props: ButtonProps) {
  const c = useContext(timePicker);
  const own = timePickerTrigger(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export type TimePickerPopupProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "end", under a trigger at the field's end.
  align?: "start" | "center" | "end";
  // Gap between trigger and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

// The popup: a `popover="auto"` element placed against the trigger, `role="dialog"`, named "Choose time" unless it
// is given `aria-label` or `aria-labelledby`. The browser closes it on Escape and a press outside; focus leaving it
// closes it too. Style it with `:popover-open` and `@starting-style`.
export function timePickerPopup(
  c: Accessor<TimePickerContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    // The browser closes it; focus goes back to the trigger first, which the browser alone does only when the
    // trigger had focus when it opened (Safari doesn't focus a clicked button).
    if (event.key === "Escape") {
      c().focusTrigger();
    }
  });
  const focusOut = action(function* (
    event: FocusEvent & { currentTarget: HTMLElement; relatedTarget: Node | null },
  ): Generator<unknown, void, any> {
    // Focus has gone elsewhere on purpose (Tab past the last column, a press outside): it stays where it went.
    if (focusLeft(event.currentTarget, trigger(), event.relatedTarget)) {
      c().setOpen(false);
    }
  });
  const p = createMemo(() => c().popover);
  const base = popoverPopupProps(p, "auto", place, () => "bottom", "end");
  const trigger = createMemo(() => c().trigger);
  const own = createMemo(() =>
    latest(() => ({
      ...base(),
      role: "dialog",
      "aria-label": "Choose time",
      tabindex: "-1",
      onKeyDown: keyDown,
      onFocusOut: focusOut,
    })),
  );
  return own;
}

export function TimePickerPopup(props: TimePickerPopupProps) {
  const c = useContext(timePicker);
  const own = timePickerPopup(c, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return (
    <FieldProvider value={() => undefined}>
      <div {...merged()}>{props.children}</div>
    </FieldProvider>
  );
}

function stepOf(c: Accessor<TimePickerContext>, unit: Accessor<TimePickerUnit>): Accessor<number> {
  return createMemo<number>(() =>
    unit() === "minute" ? c().minuteStep : unit() === "second" ? c().secondStep : 1,
  );
}

function unitLabel(unit: TimePickerUnit): string {
  return unit === "hour" ? "Hours" : unit === "minute" ? "Minutes" : unit === "second" ? "Seconds" : "AM/PM";
}

// Spread on a ListboxRoot: one column. It selects the value's `unit` and applies a choice (a click, Space or Enter)
// to the picker; Left and Right move to the neighbouring column, Enter also closes the popup. Its options are ListboxItems, one per
// entry of `columnOptions` (../internal/time-picker.js), with `value` and `disabled` as given. Its default name is
// the unit's in English ("Hours", "Minutes", "Seconds", "AM/PM"): pass `aria-label` in the app's language.
export function timePickerColumn(
  c: Accessor<TimePickerContext>,
  unit: Accessor<TimePickerUnit>,
): Accessor<PartProps> {
  const keyDown = action(function* (
    event: KeyboardEvent & { target: EventTarget | null },
  ): Generator<unknown, void, any> {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const key = event.key;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      if (focusAdjacentColumn(event.target, key === "ArrowRight" ? 1 : -1)) {
        event.preventDefault();
      }
    } else {
      if (key === "Enter" || key === " ") {
        const value = chosenOption(event.target);
        if (value === undefined) {
          return;
        }
        event.preventDefault();
        c().choose(unit(), value);
        if (key === "Enter") {
          c().close();
        }
      }
    }
  });
  // A choice is applied here, not from the listbox's `onValueChange`: that report comes in a change of its own, later,
  // and computed from the time as it was, it could undo a choice made in the next column meanwhile. The listbox's
  // selection only shows the picker's value.
  const click = action(function* (
    event: MouseEvent & { target: EventTarget | null },
  ): Generator<unknown, void, any> {
    const value = chosenOption(event.target);
    if (value !== undefined) {
      c().choose(unit(), value);
    }
  });
  // Each field read on its own (see TimePickerField): the strings settle where the context object doesn't.
  const time = createMemo(() => c().value);
  const basis = createMemo(() => c().basis);
  const blocked = createMemo(() => c().disabled || c().readOnly);
  const selected = createMemo(() => (time() === undefined ? null : columnValue(time()!, unit())));
  const step = stepOf(c, unit);
  const target = createMemo(() => columnTarget(basis(), unit(), step()));
  const own = createMemo(() =>
    latest(() => ({
      value: selected(),
      disabled: blocked(),
      "aria-label": unitLabel(unit()),
      "data-bisque-time-column": "",
      "data-unit": unit(),
      "data-target": target(),
      onKeyDown: keyDown,
      onClick: click,
    })),
  );
  return own;
}

type TimeColumnProps = { unit: TimePickerUnit } & TimePickerColumnProps;

function TimeColumn(props: TimeColumnProps) {
  const c = useContext(timePicker);
  const unit = createMemo(() => props.unit);
  const gridColumns = createMemo(() => props.gridColumns);
  const step = stepOf(c, unit);
  const basis = createMemo(() => c().basis);
  const locale = createMemo(() => c().locale);
  const hourCycle = createMemo(() => c().hourCycle);
  const min = createMemo(() => c().min);
  const max = createMemo(() => c().max);
  const optionsNow = createMemo(() =>
    columnOptions(unit(), basis(), {
      locale: locale(),
      hourCycle: hourCycle(),
      step: step(),
      min: min(),
      max: max(),
      gridColumns: gridColumns(),
    }),
  );
  const options = createProjection(() => optionsNow(), [], { key: "value" });
  const units = useContext(timePickerUnits);
  const shown = createMemo(() =>
    unit() === "dayPeriod"
      ? units().dayPeriod
      : unit() === "second"
        ? units().second
        : unit() === "minute"
          ? units().minute
          : true,
  );
  const own = timePickerColumn(c, unit);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["unit", "gridColumns"])));
  return (
    <Show when={shown()}>
      <ListboxRoot {...merged()} data-time-grid-columns={gridColumns()}>
        <For each={options}>
          {(option) => (
            <ListboxItem value={option.value} disabled={option.disabled}>
              {option.label}
            </ListboxItem>
          )}
        </For>
      </ListboxRoot>
    </Show>
  );
}

export type TimePickerColumnProps = {
  // Number of options per row in a CSS grid. Arrow keys move within the grid and Tab moves between units.
  gridColumns?: number;
} & Omit<DivProps, "children" | "defaultValue">;

// The hours: 0–23, or in a 12-hour locale the 12 hours of the value's day period (with no value, of the time the
// popup opened at).
export function TimePickerHours(props: TimePickerColumnProps) {
  return <TimeColumn {...props} unit="hour" />;
}

// The minutes, every `minuteStep`. Renders nothing with `granularity="hour"`.
export function TimePickerMinutes(props: TimePickerColumnProps) {
  return <TimeColumn {...props} unit="minute" />;
}

// The seconds, every `secondStep`. Renders nothing unless `granularity="second"`.
export function TimePickerSeconds(props: TimePickerColumnProps) {
  return <TimeColumn {...props} unit="second" />;
}

// AM and PM, in the locale's words. Renders nothing in a 24-hour locale (or with `hourCycle={24}`).
export function TimePickerDayPeriod(props: TimePickerColumnProps) {
  return <TimeColumn {...props} unit="dayPeriod" />;
}

// Spread on a ListboxRoot: the one-list variant, whole times every `interval` minutes. It selects the value when it
// is one of them; any choice (a click, Enter or Space) sets the whole time and closes the popup. Its options are
// ListboxItems, one per entry of `intervalOptions` (../internal/time-picker.js). Default name: "Times".
export function timePickerOptions(
  c: Accessor<TimePickerContext>,
  interval: Accessor<number>,
): Accessor<PartProps> {
  const keyDown = action(function* (
    event: KeyboardEvent & { target: EventTarget | null },
  ): Generator<unknown, void, any> {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      const value = chosenOption(event.target);
      if (value === undefined) {
        return;
      }
      event.preventDefault();
      c().chooseTime(value);
      c().close();
    }
  });
  // As in a column, the choice is applied here rather than from the listbox's report.
  const click = action(function* (
    event: MouseEvent & { target: EventTarget | null },
  ): Generator<unknown, void, any> {
    const value = chosenOption(event.target);
    if (value === undefined) {
      return;
    }
    c().chooseTime(value);
    c().close();
  });
  const time = createMemo(() => c().value);
  const basis = createMemo(() => c().basis);
  const granularity = createMemo(() => c().granularity);
  const blocked = createMemo(() => c().disabled || c().readOnly);
  const selected = createMemo(() => (time() === undefined ? null : timeToString(time(), granularity())));
  const target = createMemo(() => intervalTarget(basis(), interval(), granularity()));
  const own = createMemo(() =>
    latest(() => ({
      value: selected(),
      disabled: blocked(),
      "aria-label": "Times",
      "data-bisque-time-column": "",
      "data-target": target(),
      onKeyDown: keyDown,
      onClick: click,
    })),
  );
  return own;
}

export type TimePickerOptionsProps = {
  // Minutes between the options, from midnight. Default: 30.
  interval?: number;
} & Omit<DivProps, "children" | "defaultValue">;

// One listbox of whole times every `interval` minutes, from 00:00: the scheduling variant, instead of the columns.
export function TimePickerOptions(props: TimePickerOptionsProps) {
  const remember = action(function* (list: HTMLElement): Generator<unknown, void, any> {
    writeElement(list);
  });
  const c = useContext(timePicker);
  const interval = createMemo(() => (props.interval === undefined ? 30 : props.interval));
  const locale = createMemo(() => c().locale);
  const granularity = createMemo(() => c().granularity);
  const hourCycle = createMemo(() => c().hourCycle);
  const min = createMemo(() => c().min);
  const max = createMemo(() => c().max);
  // Small lists keep their ordinary listbox parts. Large lists format only while open.
  const dense = createMemo(() => granularity() !== "hour" && interval() >= 1 && interval() < 29);
  const allTimes = createMemo(() =>
    intervalOptions(locale(), interval(), granularity(), hourCycle(), min(), max()),
  );
  const optionsNow = createMemo(() => (dense() ? [] : allTimes()));
  const options = createProjection(() => optionsNow(), [], { key: "value" });
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(remember);
  const own = timePickerOptions(c, interval);
  createTimeOptionWindow(
    element,
    createMemo(() => (dense() && c().open ? allTimes() : [])),
    createMemo(() => own().value),
    createMemo(() => own()["data-target"]),
    createMemo(() => own().disabled),
  );
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(mergeProps(own(), { ref: setElement }), props, ["interval"])),
  );
  return (
    <ListboxRoot {...merged()}>
      <For each={options}>
        {(option) => (
          <ListboxItem value={option.value} disabled={option.disabled}>
            {option.label}
          </ListboxItem>
        )}
      </For>
    </ListboxRoot>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TimePickerUnitsProvider = timePickerUnits;
const TimePickerProvider = timePicker;
const FieldProvider = field;
