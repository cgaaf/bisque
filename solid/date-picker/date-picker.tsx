// Generated from src/date-picker/date-picker.rx: change that.

// Date Picker: a Date Field, a button, and a Calendar in a Popover, behind one value. Base UI has none; behaviour and
// ARIA follow React Aria's DatePicker (a `group` holding the field and the button, the button named "Calendar" plus
// the picker's label with `aria-haspopup="dialog"`, the popup a dialog named by the picker's label) and the WAI-ARIA
// Authoring Practices "Date Picker Dialog" example (picking a day closes the dialog and puts focus back on the
// button; Escape closes it).
//
// It is a composition, not a new widget: the parts are thin wrappers around ../date-field/date-field.rx and
// ../calendar/calendar.rx that give each the shared state, and the trigger and popup use the Popover family's own
// popup state (../internal/popover.rx), so the consumer states `min`, `max`, `locale` and the rest once, on the Root. The segments and the calendar's grid are those families' own
// parts, used inside the picker's: `DateFieldInput` and `DateFieldSegment` inside DatePickerGroup, `CalendarGrid`,
// `CalendarDay` and the rest inside DatePickerCalendar. Wrapping them again would add a second name for each and
// nothing else.
//
// PLATFORM. `<input type="date">` has a picker of its own, but it takes its locale from the browser, can't be styled
// or shown as a range, and its partial input can't be read (Date Field's and Calendar's source comments say what
// was measured). The popup is a native `popover="auto"` (top layer, Escape, light dismiss, the button exempt from
// light dismiss through `popovertarget`), placed under the group with CSS anchor positioning (`anchor-name` on the
// group, `position-anchor` on the popup). It is a dialog by role only, as React Aria's is: a non-modal popover, so
// focus isn't trapped and Tab leaves it.
//
// WHO OWNS WHAT. The value is the Root's: the field and the calendar are both controlled by it. Form submission
// and Field are the Root's too, through one hidden `type="date"` input (its native `min`, `max` and `required`
// are what Field and the browser check): the field and the calendar inside the picker are kept from seeing an
// enclosing FieldRoot (`provide field = undefined`), since each would otherwise register its own input, value and
// name with it and submit the value a second (and third) time. An unavailable day, or a partly typed date, is a
// custom validity message on that input. A FieldLabel names the group, and Field's error describes it.
//
// TYPING. Date Field reports a value on every digit (typing a year reports 0002, 0020, 0202, 2026) and has no
// commit event. The picker passes each one on (`onValueChange`), as the field does; the calendar's selection follows
// every value, and its visible month follows a complete value inside [min, max] that isn't on the page already, so
// it settles on the last. A typed date outside [min, max] or unavailable is kept and marks the picker invalid,
// never corrected.
//
// OPENING AND CLOSING. Opening moves focus to the selected day, else today (the calendar's `autoFocus`). Picking a
// day closes the popup (unless `closeOnSelect` is false) and focuses the button: an engine restores focus itself
// only when focus was inside the popup and the button had it before (WebKit doesn't focus a pressed button), so the
// part does it. Escape and a press outside close it as the browser does; when that leaves focus on the closed popup
// (WebKit, after a press opened it), the part moves it to the button. A disabled or read-only picker's button is
// disabled, so the popup can't open. A form reset applies the picker's value after the field's and the calendar's
// own reset handlers have run.
//
// The popup's state is `createPopoverState` (../internal/popover.rx), held by the Root, as Select does; the trigger
// and popup spread its props. A controlled `open` goes straight to it: an owner that keeps `open` true through
// Escape or a press outside has the popup shown again. Not a PopoverRoot: the picker's own context
// carries the popup's state, so its parts need no second context.
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  createStore,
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
import { parseDate, dateToString, isDateInRange } from "../../src/internal/impl/date.ts";
import { isVisible, pageFor } from "../../src/internal/impl/calendar.ts";
import { createFormReset, setInputValue } from "../../src/internal/impl/field.ts";
import { createIncompleteValidity } from "../../src/internal/impl/segmented-field.ts";
import { mergeOuterProps, createFocusReturn, afterOtherResets } from "../../src/internal/impl/date-picker.ts";
import { DateFieldRoot, dateField } from "../date-field/date-field.tsx";
import { CalendarRoot, calendar } from "../calendar/calendar.tsx";
import {
  createPopoverState,
  popoverTriggerProps,
  popoverPopupProps,
  type PopoverState,
} from "../internal/popover.tsx";
import { field, type FieldContext, fieldGroupProps } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type PartProps,
  type PlacementProps,
  type PlainDate,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// What the parts both pickers share read (DatePickerGroup's props, the trigger's and the popup's): the Date Range
// Picker's context has these fields too.
export type DatePickerShared = {
  min: PlainDate | undefined;
  max: PlainDate | undefined;
  isDateUnavailable: ((date: PlainDate) => boolean) | undefined;
  locale: string | string[] | undefined;
  firstDayOfWeek: number | undefined;
  placeholderValue: PlainDate | undefined;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  closeOnSelect: boolean;
  // Whether the popup is open.
  open: boolean;
  // The popup's state (../internal/popover.rx): open, the trigger and popup elements, `setOpen`.
  popover: PopoverState;
  // The value is outside [min, max], unavailable or incomplete, or the Field says so.
  invalid: boolean;
  // What names the picker (FieldLabel's id, the group's `aria-labelledby`, or the group's own id when it has an
  // `aria-label`): the trigger, the popup and the calendar are named by it too.
  labelledBy: string | undefined;
  // The group's `anchor-name`, the popup's `position-anchor`.
  anchorName: string;
  // The enclosing FieldRoot's context, which only the Root and the group use.
  field: FieldContext | undefined;
  // `<count>:<ISO date>` of the last typed date the calendar's page should show.
  follow: string;
  setLabelledBy: (id: string | undefined) => void;
};

export type DatePickerContext = DatePickerShared & {
  // The date chosen or typed; undefined while the field is empty or incomplete.
  value: PlainDate | undefined;
  // Some segments are filled and others not.
  incomplete: boolean;
  // The value is a day `isDateUnavailable` refuses.
  unavailable: boolean;
  // The field reported a value.
  type: (value: PlainDate | undefined) => void;
  // The calendar selected a day.
  select: (value: PlainDate) => void;
  setIncomplete: (incomplete: boolean) => void;
};

export const datePicker = createContext<Accessor<DatePickerContext>>();

export type DatePickerRootProps = {
  // The date. `null` is controlled and empty; leaving it out lets the picker hold its own value.
  value?: PlainDate | null;
  defaultValue?: PlainDate;
  // Called with each date the field makes (each digit typed into a year too) or the calendar selects, and with
  // undefined when the field becomes empty or incomplete.
  onValueChange?: (value: PlainDate | undefined) => void;
  open?: boolean;
  // Default: false.
  defaultOpen?: boolean;
  // Called when the popup opens or closes.
  onOpenChange?: (open: boolean) => void;
  // The earliest valid date: earlier days can't be picked, and a typed one is kept and invalid.
  min?: PlainDate;
  // The latest valid date: later days can't be picked, and a typed one is kept and invalid.
  max?: PlainDate;
  // Days that can't be picked (booked, closed). A typed one is kept and invalid.
  isDateUnavailable?: (date: PlainDate) => boolean;
  // The locale of the field's segments and the calendar's names. Default: the browser's.
  locale?: string | string[];
  // 1 (Monday) to 7 (Sunday). Default: the locale's.
  firstDayOfWeek?: number;
  // What an empty segment starts from when stepped with the arrow keys. Default: today.
  placeholderValue?: PlainDate;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  // With a name (or inside a named FieldRoot), a hidden date input submits the ISO date (`2026-11-17`); nothing
  // while it is empty or incomplete.
  name?: string;
  form?: string;
  // Whether picking a day closes the popup. Default: true.
  closeOnSelect?: boolean;
  // The validation message while some segments are filled and others not. Default: "Enter a complete date."
  incompleteMessage?: string;
  // The validation message for a day `isDateUnavailable` refuses. Default: "This date is unavailable."
  unavailableMessage?: string;
  children?: JSX.Element;
};

// An id or id list the consumer gave (`id`, `aria-labelledby`), or none.
function idRef(given: string | false | undefined): string | undefined {
  return given === false || given === "" ? undefined : given;
}

export function DatePickerRoot(props: DatePickerRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that updates the
  // picker: a handler that saves holds its change until the answer lands, and the picker would be held with it.
  const change = action(function* (next: PlainDate | undefined): Generator<unknown, void, any> {
    if (dateToString(next) === text()) {
      return;
    }
    setHeld((draft) => {
      draft.date = next;
    });
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const type = action(function* (next: PlainDate | undefined): Generator<unknown, void, any> {
    change(next);
    if (next !== undefined && isDateInRange(next, low(), high())) {
      const count = followCount() + 1;
      setFollowCount(count);
      setFollow(`${count}:${dateToString(next)}`);
    }
  });
  const select = action(function* (next: PlainDate): Generator<unknown, void, any> {
    change(next);
  });
  const setIncomplete = action(function* (next: boolean): Generator<unknown, void, any> {
    writeIncomplete(next);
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
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  // The form has put the hidden input back to its default attribute (none): the picker goes back to its default,
  // or to the owner's value, and Field takes it as the value it starts from.
  const reset = action(function* (): Generator<unknown, void, any> {
    afterOtherResets(applyReset);
  });
  const applyReset = action(function* (): Generator<unknown, void, any> {
    const next = isControlled() ? text() : initial();
    if (!isControlled() && next !== text()) {
      change(parseDate(next, undefined));
    }
    setInputValue(input(), next);
    if (f()) {
      f()!.reset(next);
    }
  });
  const f = useContext(field);
  // Temporal values are boxed (../internal/date.d.rx): a source seeded with one breaks its methods.
  const [held, setHeld] = createStore<{ date: PlainDate | undefined }>(
    untrack(() => ({ date: untrack(() => props.defaultValue) })),
  );
  const [incomplete, writeIncomplete] = createSignal<boolean>(false);
  const [labelledBy, writeLabelledBy] = createSignal<string | undefined>(undefined);
  const [follow, setFollow] = createSignal<string>("");
  const [followCount, setFollowCount] = createSignal<number>(0);
  const [input, writeInput] = createSignal<HTMLInputElement | undefined>(undefined);
  // `value` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: DatePickerRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled", "readOnly"],
    [],
  );
  const given = createMemo(() => safe.value);
  const isControlled = createMemo(() => given() !== undefined);
  const current = createMemo(() => (isControlled() ? (given() ?? undefined) : held.date));
  const text = createMemo(() => dateToString(current()));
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
  const isUnavailable = createMemo(
    () => current() !== undefined && check() !== undefined && check()!(current()!),
  );
  const outOfRange = createMemo(() => current() !== undefined && !isDateInRange(current(), low(), high()));
  const isInvalid = createMemo(
    () => outOfRange() || isUnavailable() || incomplete() || f()?.state.valid === false,
  );
  const pickerId = createId("date-picker");
  const anchorName = createMemo(() => `--${pickerId}`);
  // The popup's state is the Popover family's own (../internal/popover.rx, as Select uses it), not a PopoverRoot: a
  // controlled `open` goes straight to it, so the browser's popover follows it, and a close the owner refuses is
  // shown again.
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  // Content that loads or fails inside the open popup replaces what had focus: focus stays in the popup.
  createKeptFocus(
    createMemo(() => state().popup),
    createMemo(() => state().open),
  );
  // Forms and Field.
  const inputName = createMemo(() => props.name ?? f()?.name);
  const initial = createMemo(() => untrack(() => text()));
  createIncompleteValidity(
    input,
    createMemo(() =>
      incomplete()
        ? (latest(() => props.incompleteMessage) ?? "Enter a complete date.")
        : isUnavailable()
          ? (latest(() => props.unavailableMessage) ?? "This date is unavailable.")
          : "",
    ),
  );
  createFormReset(input, reset);
  const self = createMemo(() =>
    latest(() => ({
      value: current(),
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
      incomplete: incomplete(),
      unavailable: isUnavailable(),
      labelledBy: labelledBy(),
      anchorName: anchorName(),
      field: f(),
      follow: follow(),
      type: type,
      select: select,
      setIncomplete: setIncomplete,
      setLabelledBy: setLabelledBy,
    })),
  );
  watch(
    () => [text()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <DatePickerProvider value={self}>
      <>
        {props.children}
        <Show when={inputName() !== undefined || f() !== undefined}>
          <input
            type="date"
            hidden
            aria-hidden="true"
            tabindex="-1"
            name={inputName()}
            form={props.form}
            min={low() === undefined ? undefined : dateToString(low())}
            max={high() === undefined ? undefined : dateToString(high())}
            step="any"
            value={text()}
            disabled={isDisabled()}
            readonly={isReadOnly()}
            required={isRequired()}
            ref={setInput}
          />
        </Show>
      </>
    </DatePickerProvider>
  );
}

// Reports a field's partial state to its picker, from inside the field's root. For the pickers' own use.
export function DatePickerFieldState(props: { onIncomplete: (incomplete: boolean) => void }) {
  const report = action(function* (incomplete: boolean): Generator<unknown, void, any> {
    props.onIncomplete(incomplete);
  });
  const c = useContext(dateField);
  watch(
    () => [c().incomplete] as const,
    ([$0]) => {
      return report($0);
    },
  );
  return <>{""}</>;
}

// The group's own props: the field's `role="group"` is Date Field's; these add the Field's labelling and state,
// the picker's invalid state and the anchor the popup is placed against.
export function datePickerGroup(p: Accessor<DatePickerShared>, id: Accessor<string>): Accessor<PartProps> {
  const inField = fieldGroupProps(createMemo(() => p().field));
  const isInvalid = createMemo(() => p().invalid);
  const anchor = createMemo(() => p().anchorName);
  return createMemo<PartProps>(() => ({
    ...inField(),
    id: id(),
    "aria-invalid": isInvalid() ? "true" : undefined,
    "data-invalid": isInvalid() ? "" : undefined,
    style: { "anchor-name": anchor() },
  }));
}

// The date field and the trigger, in one `role="group"`: Date Field's root, given the picker's value and options.
// Put a DateFieldInput (with its DateFieldSegments) and a DatePickerTrigger inside. Name it with a FieldLabel,
// `aria-label` or `aria-labelledby`.
export function DatePickerGroup(props: DivProps) {
  const p = useContext(datePicker);
  const generatedId = createId("date-picker-group");
  const groupId = createMemo<string>(() => idRef(props.id) ?? generatedId);
  const labelledBy = createMemo(
    () =>
      p().field?.labelId ??
      idRef(props["aria-labelledby"]) ??
      (props["aria-label"] !== undefined ? groupId() : undefined),
  );
  // `children` is read only as `props.children`, below the field's provision: destructured or merged, it would be
  // built first and find no `dateField` (mergeOuterProps leaves it out).
  const rest = omit(props, "id");
  const own = datePickerGroup(p, groupId);
  const merged = createMemo(() => latest(() => mergeOuterProps(own(), rest)));
  // Each field of the context through an equation of its own: the context is a new object whenever any field
  // changes (the popup opening), and a prop read from it directly would be read again each time, which rebuilds
  // the field's options and segments, new but equal (UNSTABLE_MEMO_OUTPUT).
  const value = createMemo(() => p().value ?? null);
  const onType = createMemo(() => p().type);
  const onIncomplete = createMemo(() => p().setIncomplete);
  const low = createMemo(() => p().min);
  const high = createMemo(() => p().max);
  const loc = createMemo(() => p().locale);
  const placeholder = createMemo(() => p().placeholderValue);
  const isDisabled = createMemo(() => p().disabled);
  const isReadOnly = createMemo(() => p().readOnly);
  const isRequired = createMemo(() => p().required);
  // The field doesn't see the FieldRoot, so the picker gives its segments the Field's description and error ids and
  // its invalid state: an unavailable day, or the Field's verdict (a date outside min/max the field marks itself; a
  // partial one counts once the Field has validated it, as for a Date Field on its own).
  const segmentsInvalid = createMemo(() => p().unavailable || p().field?.state.valid === false);
  const describedBy = createMemo(() => p().field?.describedBy);
  watch(
    () => [labelledBy()] as const,
    ([$0]) => {
      return p().setLabelledBy($0);
    },
  );
  return (
    <FieldProvider value={() => undefined}>
      <DateFieldRoot
        {...merged()}
        value={value()}
        onValueChange={onType()}
        min={low()}
        max={high()}
        locale={loc()}
        placeholderValue={placeholder()}
        disabled={isDisabled()}
        readOnly={isReadOnly()}
        required={isRequired()}
        invalid={segmentsInvalid()}
        describedBy={describedBy()}
      >
        {props.children}
        <DatePickerFieldState onIncomplete={onIncomplete()} />
      </DateFieldRoot>
    </FieldProvider>
  );
}

// Spread on a <button>: `popovertarget` opens and closes the popup (it only works on a button). Named "Calendar" and
// by the picker's label, disabled with the picker or while it is read-only.
export function datePickerTrigger(p: Accessor<DatePickerShared>, id: Accessor<string>): Accessor<PartProps> {
  const pop = createMemo(() => p().popover);
  const base = popoverTriggerProps(pop);
  const isDisabled = createMemo(() => p().disabled || p().readOnly);
  const name = createMemo(() => p().labelledBy);
  const own = createMemo(() =>
    latest(() => ({
      ...base(),
      id: id(),
      "aria-label": "Calendar",
      "aria-labelledby": name() !== undefined ? `${id()} ${name()}` : undefined,
      "aria-haspopup": "dialog",
      disabled: isDisabled() ? true : undefined,
    })),
  );
  return own;
}

// The button that opens the popup. Pass `aria-label` to translate "Calendar".
export function DatePickerTrigger(props: ButtonProps) {
  const p = useContext(datePicker);
  const generatedId = createId("date-picker-trigger");
  const triggerId = createMemo<string>(() => idRef(props.id) ?? generatedId);
  const own = datePickerTrigger(p, triggerId);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["id"])));
  return <button {...merged()}>{props.children}</button>;
}

export type DatePickerPopupProps = {
  // Which side of the group it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the group it lines up with. Default: "start".
  align?: "start" | "center" | "end";
  // Gap between group and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

// The popup's props: a `popover="auto"` element with `role="dialog"`, named by the picker's label, and placed
// against the group (`position-anchor`), not the trigger.
export function datePickerPopup(
  p: Accessor<DatePickerShared>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const pop = createMemo(() => p().popover);
  const base = popoverPopupProps(pop, "auto", place, () => "bottom", "start");
  const name = createMemo(() => p().labelledBy);
  const anchor = createMemo(() => p().anchorName);
  const own = createMemo(() => ({
    role: "dialog",
    "aria-labelledby": name(),
    style: { "position-anchor": anchor() },
  }));
  const merged = createMemo(() => latest(() => mergeProps(base(), own())));
  return merged;
}

// The popover holding the calendar. Style it with `:popover-open` and `@starting-style`.
export function DatePickerPopup(props: DatePickerPopupProps) {
  const p = useContext(datePicker);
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

// Turns the calendar's page to a date typed into a field (`follow`, `<count>:<ISO date>`), from inside the
// calendar's root. For the pickers' own use.
export function DatePickerMonthFollower(props: { follow: string }) {
  const show = action(function* (follow: string): Generator<unknown, void, any> {
    const date = parseDate(follow.slice(follow.indexOf(":") + 1), undefined);
    const count = c().months.length;
    if (date !== undefined && !isVisible(date, c().month, count)) {
      c().setMonth(pageFor(date, c().month, count));
    }
  });
  const c = useContext(calendar);
  watch(
    () => [props.follow] as const,
    ([$0]) => {
      if ($0 !== "") {
        show($0);
      }
    },
  );
  return <>{""}</>;
}

export type DatePickerCalendarProps = {
  // How many months are shown side by side. Default: 1.
  numberOfMonths?: number;
  // Always six rows. Default: false.
  fixedWeeks?: boolean;
  // The day marked as today. Default: today in `timeZone`.
  today?: PlainDate;
  // The time zone "today" is in. Default: the system's.
  timeZone?: string;
  // A column of ISO week numbers. Default: false.
  showWeekNumbers?: boolean;
  weekNumberLabel?: string;
} & Omit<DivProps, "defaultValue" | "onChange">;

// Calendar's root, given the picker's value and options. Put Calendar's own parts inside (CalendarGrid,
// CalendarGridBody, CalendarPreviousMonth…). Opening the popup focuses the selected day, else today; picking a day
// closes the popup and focuses the trigger, unless the Root's `closeOnSelect` is false.
export function DatePickerCalendar(props: DatePickerCalendarProps) {
  // Focus goes to the trigger first, so it leaves the popup before it closes, in every engine.
  const done = action(function* (date: PlainDate): Generator<unknown, void, any> {
    if (!p().closeOnSelect) {
      return;
    }
    focusElement(pop().trigger);
    pop().setOpen(false);
  });
  const p = useContext(datePicker);
  const pop = createMemo(() => p().popover);
  const named = createMemo(() => props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined);
  // Each field of the context through an equation of its own (DatePickerGroup says why).
  const name = createMemo(() => (named() ? undefined : p().labelledBy));
  const value = createMemo(() => p().value ?? null);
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
      <CalendarRoot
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
      </CalendarRoot>
    </FieldProvider>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const DatePickerProvider = datePicker;
const FieldProvider = field;
