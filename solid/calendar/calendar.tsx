// Generated from src/calendar/calendar.rx: change that.

// A month grid for picking a day (CalendarRoot) or a range of days (RangeCalendarRoot). The parts are those of a
// Base UI-style Calendar (the Solid port in solid-bedrock: root, day grid, header cells, day cell and button, month
// label, previous/next month, month and year selects, week number). The keyboard and grid semantics follow the
// WAI-ARIA Authoring Practices "Date Picker Dialog" example and its grid
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/); range selection follows
// React Aria's RangeCalendar (first press anchors, hover and the arrow keys preview, a second press completes,
// Escape cancels, and by default a range can't span an unavailable day).
//
// PLATFORM. `<input type="date">` is Baseline (`pnpm baseline input-date-time`), but its picker is the browser's:
// it can't be styled, shown inline, shown as several months, or made to pick a range, so it can't be a calendar.
// What the platform does give is the table: the grid is a real `<table role="grid">`, so rows, column headers
// (`<th scope="col">`, named with the weekday's long name) and cells come from the elements, and `role="grid"`
// makes the cells grid cells that carry `aria-selected`. Divs would need a role on every row and cell to say the
// same. Each day is a native `<button>`: Enter and Space press it, `disabled` takes it out of focus and of the
// accessibility tree's actions, and `:focus-visible` styles the focused day. The month and year selects are native
// `<select>`s. Dates are Temporal values (`src/internal/date.*`, which says how `.rx` must hold them).
//
// WHAT THIS FAMILY ADDS: the grid's keyboard (APG: arrows by day and week, Home/End to the week's start and end,
// PageUp/PageDown by month, with Shift by year, left and right swapped when the calendar is laid out right to left;
// moving past the visible months turns the page and focus follows the day), one Tab stop (the day focus was last on
// if it is visible, else the selected day, else today, else the first available day), selection, range preview,
// min/max, unavailable days (`isDateUnavailable`: focusable and announced, `aria-disabled`, not selectable), several
// months side by side, and the form wiring.
//
// DAYS: `min`/`max` and `disabled` make a day's button `disabled` (`data-disabled`): it can't be focused or
// pressed. `isDateUnavailable` keeps it focusable with `aria-disabled="true"` and `data-unavailable`. A day of the
// next or previous month that fills a row (`data-outside-month`) is shown, `disabled` and hidden from assistive
// technology: with several months it repeats a day of the next grid. Hide it with
// `[data-outside-month] { visibility: hidden }` if it shouldn't show.
//
// RENDERING YOUR OWN GRID. CalendarGridHeader and CalendarGridBody render every row and cell. To render them
// yourself, read `use calendarGridState` (its `weeks`) inside a CalendarGrid and loop with keyed equations, or every
// cell element is replaced on each move and focus is lost:
//   g = use calendarGridState
//   weeks key key = g.weeks
//   {for week in weeks {
//     days key key = week.days
//     <tr>{for day in days { <CalendarDayCell day={day}><CalendarDay /></CalendarDayCell> }}</tr>
//   }}
// Several months: `for month in c.months { <CalendarGrid offset={month.offset}>…</CalendarGrid> }`, keyed the same
// way (`months key key = c.months`).
//
// FORMS: with `name` (or inside a named FieldRoot) CalendarRoot submits the ISO date (`2026-11-17`, empty for none).
// RangeCalendarRoot submits two entries, `<name>-start` and `<name>-end`, or the names `startName` and `endName`
// give. A form reset restores the default value. Inside a FieldRoot the root is the field's control: the field's
// label names it, and its value (the ISO string, or `{ start, end }` ISO strings for a range) is validated.
//
// COMPOSING A DATE PICKER. A picker renders these parts in a Popover, with a controlled `value`:
// - `onSelectionComplete` says a selection is finished, so the popup can close: on every press of a selectable day
//   (the same day again included) for CalendarRoot, on the second press for RangeCalendarRoot.
// - `autoFocus={open}`, whenever it turns true, drops a range left half-chosen and moves focus to the selected day
//   (the range's start), turning the page to it; with nothing selected, to the grid's Tab stop (today, else the
//   first available day). It waits up to two frames for the popover to be shown. A part inside the root can
//   instead call `c.focusGrid()`, or `c.focusDate(date)` to show and focus a given day.
// - While a range is under way (`c.pending`), Escape cancels it and is prevented, so an enclosing `popover="auto"`
//   stays open; the next Escape closes the popup as usual.
// - Otherwise the visible month doesn't follow a controlled `value`: pass `month` to choose it, or call
//   `c.focusDate(value)`.
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createProjection,
  createSignal,
  createStore,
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
  withoutHandlers,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFormReset, setInputValue, isEmptyView } from "../../src/internal/impl/field.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import {
  isSameDay,
  isSameMonth,
  isDateInRange,
  isMonthInRange,
  isWeekend,
  today,
  monthGrid,
  weekdayNames,
  formatDayLabel,
  formatDayNumber,
  formatWeekNumber,
  monthOptions,
  yearOptions,
  dateMoveForKey,
  moveDate,
  normalizeRange,
  isInRange,
  isRangeStart,
  isRangeEnd,
  previewRange,
  rangeHasDisabledDate,
  dateToString,
} from "../../src/internal/impl/date.ts";
import {
  visibleMonths,
  pageFor,
  tabStopDate,
  isRtl,
  createDayFocus,
} from "../../src/internal/impl/calendar.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import { field, type FieldContext, fieldGroupProps } from "../field/context.tsx";
import {
  type DivProps,
  type ButtonProps,
  type SpanProps,
  type TableProps,
  type TableSectionProps,
  type TableHeaderCellProps,
  type TableCellProps,
  type SelectElementProps,
  type PartProps,
  type PlainDate,
  type PlainYearMonth,
  type DateRange,
  type CalendarDay,
  type CalendarWeek,
  type CalendarOption,
  type WeekdayName,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type CalendarMonth = import("../../src/internal/impl/calendar.ts").CalendarMonth;

export type CalendarLocale = string | string[] | undefined;

export type CalendarMode = "single" | "range";

export type CalendarContext = {
  mode: CalendarMode;
  locale: CalendarLocale;
  // The visible months, the first one being `month`; `offset` places each one (CalendarGrid's `offset`).
  months: CalendarMonth[];
  month: PlainYearMonth;
  // The days of the week in grid order, short names with the long one as `name`.
  weekdays: WeekdayName[];
  firstDayOfWeek: number | undefined;
  fixedWeeks: boolean;
  showWeekNumbers: boolean;
  weekNumberLabel: string;
  min: PlainDate | undefined;
  max: PlainDate | undefined;
  isDateUnavailable: ((date: PlainDate) => boolean) | undefined;
  disabled: boolean;
  readOnly: boolean;
  today: PlainDate;
  // The selected day (CalendarRoot).
  value: PlainDate | undefined;
  // The selected range (RangeCalendarRoot), complete.
  range: DateRange | undefined;
  // What the days show as selected: the range, or while one is under way, from its first day to the day hovered
  // or focused. Undefined for CalendarRoot.
  highlighted: DateRange | undefined;
  // A range is under way: its first day has been pressed.
  pending: boolean;
  // The ISO key of the day that is the grid's Tab stop.
  focusKey: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  // Presses a day: selects it, or starts or completes a range.
  selectDate: (date: PlainDate) => void;
  // Moves focus to a day, turning the page to show it.
  focusDate: (date: PlainDate) => void;
  // Moves focus to the grid's Tab stop.
  focusGrid: () => void;
  // A day took focus (by Tab or a press): it becomes the Tab stop.
  setFocused: (date: PlainDate) => void;
  hoverDate: (date: PlainDate) => void;
  keyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }, date: PlainDate) => void;
  // Shows another month as the first visible one.
  setMonth: (month: PlainYearMonth) => void;
  // Turns `delta` pages (a page is `numberOfMonths` months).
  turnPage: (delta: number) => void;
  // Cancels a range that is under way.
  cancelRange: () => void;
};

export const calendar = createContext<Accessor<CalendarContext>>();

// What both roots take.
export type CalendarSharedProps = {
  // The first visible month.
  month?: PlainYearMonth;
  // Default: the month of the value, else of today.
  defaultMonth?: PlainYearMonth;
  // Called with the first visible month when a part or a key turns the page.
  onMonthChange?: (month: PlainYearMonth) => void;
  // The earliest day that can be focused or selected.
  min?: PlainDate;
  // The latest day that can be focused or selected.
  max?: PlainDate;
  // Days that can be focused and are announced, but can't be selected (booked, closed).
  isDateUnavailable?: (date: PlainDate) => boolean;
  disabled?: boolean;
  // Days can be focused and moved between, but not selected.
  readOnly?: boolean;
  required?: boolean;
  // The locale for names, labels, the first day of the week and the weekend. Default: the browser's.
  locale?: string | string[];
  // 1 (Monday) to 7 (Sunday). Default: the locale's.
  firstDayOfWeek?: number;
  // Always six rows, so the grid's height doesn't change from month to month. Default: false.
  fixedWeeks?: boolean;
  // How many months are shown side by side; the previous and next buttons turn this many. Default: 1.
  numberOfMonths?: number;
  // The time zone "today" is in. Default: the system's.
  timeZone?: string;
  // The day marked as today. Default: today in `timeZone`.
  today?: PlainDate;
  // When it turns true (or on mount, if it starts true), moves focus to the selected day (the range's start),
  // turning the page to it, else to the grid's Tab stop; a range left half-chosen is dropped. Default: false.
  autoFocus?: boolean;
  // CalendarGridHeader and CalendarGridBody add a column of ISO week numbers. Default: false.
  showWeekNumbers?: boolean;
  // The week number column's name, and the start of each week number's: "Week" makes "Week 47". Default: "Week".
  weekNumberLabel?: string;
  children?: JSX.Element;
} & Omit<DivProps, "defaultValue" | "onChange" | "children">;

// The shared props come first: scripts/gen-api.mjs reads an alias up to its first unindented line.
export type CalendarRootProps = CalendarSharedProps & {
  // The selected day; `null` for none, under control.
  value?: PlainDate | null;
  defaultValue?: PlainDate;
  // Called with the day selected.
  onValueChange?: (value: PlainDate) => void;
  // Called on every press of a selectable day, the selected day again included: a picker closes its popup here.
  onSelectionComplete?: (value: PlainDate) => void;
  // Submits the ISO date under this name with a form.
  name?: string;
};

// The shared props come first: scripts/gen-api.mjs reads an alias up to its first unindented line.
export type RangeCalendarRootProps = CalendarSharedProps & {
  // The selected range; `null` for none, under control.
  value?: DateRange | null;
  defaultValue?: DateRange;
  // Called with the range once its second day is pressed.
  onValueChange?: (value: DateRange) => void;
  // Called when a range is completed (its second press), even if it equals the one selected.
  onSelectionComplete?: (value: DateRange) => void;
  // Allows a range across unavailable days. Default: false (a second press that would include one is ignored).
  allowsNonContiguousRanges?: boolean;
  // Submits the range as `<name>-start` and `<name>-end`.
  name?: string;
  // The start date's name with a form. Default: `<name>-start`.
  startName?: string;
  // The end date's name with a form. Default: `<name>-end`.
  endName?: string;
};

type CalendarCoreProps = {
  value?: any;
  defaultValue?: any;
  onValueChange?: (value: any) => void;
  onSelectionComplete?: (value: any) => void;
  allowsNonContiguousRanges?: boolean;
  name?: string;
  startName?: string;
  endName?: string;
} & CalendarSharedProps;

type Held = { date: PlainDate | undefined; start: PlainDate | undefined; end: PlainDate | undefined };

type Pending = { anchor: PlainDate | undefined; hover: PlainDate | undefined };

type FocusRequest = { key: string; count: number };

function rangeKey(start: PlainDate | undefined, end: PlainDate | undefined): string {
  return start === undefined || end === undefined ? "" : `${dateToString(start)}/${dateToString(end)}`;
}

type CalendarInputs = {
  // Whether the hidden inputs take part: a name was given, or the root is in a FieldRoot.
  show: boolean;
  name: string | undefined;
  startName: string | undefined;
  endName: string | undefined;
  // ISO strings, "" for none.
  value: string;
  start: string;
  end: string;
  required: boolean;
  disabled: boolean;
};

type CalendarRootState = {
  context: CalendarContext;
  // Spread on the root element.
  root: PartProps;
  inputs: CalendarInputs;
};

// Everything both roots own: a CalendarRoot is this in "single" mode, a RangeCalendarRoot in "range" mode. It is a
// function, not a component both roots render: a root that spread its props onto an inner component made the
// checker believe the inner component's actions read `value` uncaught, and refuse an app whose value comes from a
// request (UNCAUGHT_ACTION_FAILURE), though `value` is read only through `createSafeProps`.
// The hidden inputs are the roots' own (`input`, `endInput`): an action in a root that read this function's result
// would be refused the same way.
function calendarRootState(
  props: Accessor<CalendarCoreProps>,
  f: Accessor<FieldContext | undefined>,
  input: Accessor<HTMLInputElement | undefined>,
  endInput: Accessor<HTMLInputElement | undefined>,
  mode: CalendarMode,
): Accessor<CalendarRootState> {
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that updates the
  // calendar: a handler that saves holds its change until the answer lands, and the days would be held with it.
  const notifyValue = action(function* (next: any): Generator<unknown, void, any> {
    if (props().onValueChange) {
      const report = props().onValueChange;
      onFlush(() => {
        report!(next);
      });
    }
  });
  const notifyComplete = action(function* (next: any): Generator<unknown, void, any> {
    if (props().onSelectionComplete) {
      const report = props().onSelectionComplete;
      onFlush(() => {
        report!(next);
      });
    }
  });
  const setMonth = action(function* (month: PlainYearMonth): Generator<unknown, void, any> {
    if (isSameMonth(month, firstMonth())) {
      return;
    }
    setView((draft) => {
      draft.month = month;
    });
    if (props().onMonthChange) {
      const report = props().onMonthChange;
      onFlush(() => {
        report!(month);
      });
    }
  });
  const turnPage = action(function* (delta: number): Generator<unknown, void, any> {
    setMonth(firstMonth().add({ months: delta * count() }));
  });
  const requestFocus = action(function* (date: PlainDate): Generator<unknown, void, any> {
    setRequest({ key: date.toString(), count: request().count + 1 });
  });
  const focusDate = action(function* (date: PlainDate): Generator<unknown, void, any> {
    writeFocused((draft) => {
      draft.date = date;
    });
    setMonth(pageFor(date, firstMonth(), count()));
    if (isPending()) {
      setPendingRange((draft) => {
        draft.hover = date;
      });
    }
    requestFocus(date);
  });
  const focusGrid = action(function* (): Generator<unknown, void, any> {
    setRequest({ key: focusKey(), count: request().count + 1 });
  });
  const setFocused = action(function* (date: PlainDate): Generator<unknown, void, any> {
    writeFocused((draft) => {
      draft.date = date;
    });
    if (isPending()) {
      setPendingRange((draft) => {
        draft.hover = date;
      });
    }
  });
  const hoverDate = action(function* (date: PlainDate): Generator<unknown, void, any> {
    if (isPending()) {
      setPendingRange((draft) => {
        draft.hover = date;
      });
    }
  });
  const cancelRange = action(function* (): Generator<unknown, void, any> {
    setPendingRange(() => ({ anchor: undefined, hover: undefined }));
  });
  const selectDate = action(function* (date: PlainDate): Generator<unknown, void, any> {
    // WebKit doesn't focus a pressed button: the pressed day becomes the Tab stop here too.
    writeFocused((draft) => {
      draft.date = date;
    });
    if (isDisabled() || isReadOnly()) {
      return;
    }
    if (!isDateInRange(date, minDate(), maxDate()) || (unavailable() !== undefined && unavailable()!(date))) {
      return;
    }
    if (!isRange()) {
      if (!isSameDay(date, selectedDate())) {
        setHeld((draft) => {
          draft.date = date;
        });
        notifyValue(date);
      }
      notifyComplete(date);
      return;
    }
    const anchor = pendingRange.anchor;
    if (anchor === undefined) {
      setPendingRange(() => ({ anchor: date, hover: date }));
      return;
    }
    const range = normalizeRange(anchor, date);
    if (range === undefined) {
      return;
    }
    if (contiguous() && rangeHasDisabledDate(range, selectLimits())) {
      return;
    }
    setPendingRange(() => ({ anchor: undefined, hover: undefined }));
    if (rangeKey(range.start, range.end) !== valueKey()) {
      setHeld((draft) => {
        draft.start = range.start;
      });
      setHeld((draft) => {
        draft.end = range.end;
      });
      notifyValue(range);
    }
    notifyComplete(range);
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
    date: PlainDate,
  ): Generator<unknown, void, any> {
    if (event.key === "Escape") {
      if (isPending()) {
        event.preventDefault();
        cancelRange();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const move = dateMoveForKey(event.key, event.shiftKey, isRtl(event.currentTarget));
    if (move === undefined) {
      return;
    }
    event.preventDefault();
    focusDate(
      moveDate(date, move, { min: minDate(), max: maxDate(), locale: locale(), firstDayOfWeek: firstDay() }),
    );
  });
  // Opening a picker: a range left half-chosen when it closed is dropped, and focus goes to the selected day (the
  // range's start), turning the page to it, whatever day focus was last on; with nothing selected, to the Tab stop.
  const focusOnOpen = action(function* (): Generator<unknown, void, any> {
    cancelRange();
    const target = selectedDate() ?? startDate();
    if (target !== undefined && isDateInRange(target, minDate(), maxDate())) {
      focusDate(target);
    } else {
      focusGrid();
    }
  });
  const reset = action(function* (): Generator<unknown, void, any> {
    setPendingRange(() => ({ anchor: undefined, hover: undefined }));
    const date = isControlled() ? selectedDate() : initialDate();
    const start = isControlled() ? startDate() : initialStart();
    const end = isControlled() ? endDate() : initialEnd();
    setInputValue(input(), isRange() ? dateToString(start) : dateToString(date));
    setInputValue(endInput(), dateToString(end));
    const changed = isRange() ? rangeKey(start, end) !== valueKey() : dateToString(date) !== valueKey();
    if (!isControlled() && changed) {
      setHeld(() => ({ date: date, start: start, end: end }));
      if (isRange() && start !== undefined && end !== undefined) {
        notifyValue({ start: start, end: end });
      }
      if (!isRange() && date !== undefined) {
        notifyValue(date);
      }
    }
    if (f()) {
      f()!.reset(
        isRange()
          ? start === undefined || end === undefined
            ? null
            : { start: dateToString(start), end: dateToString(end) }
          : date === undefined
            ? null
            : dateToString(date),
      );
    }
  });
  const writeElement = action(function* (div: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(div);
  });
  const isRange = createMemo(() => mode === "range");
  // Temporal values are held in a box (../internal/date.d.rx): a source seeded with one breaks its methods.
  const [held, setHeld] = createStore<Held>(
    untrack(() => ({
      date: untrack(() => (isRange() ? undefined : props().defaultValue)),
      start: untrack(() => (isRange() ? props().defaultValue?.start : undefined)),
      end: untrack(() => (isRange() ? props().defaultValue?.end : undefined)),
    })),
  );
  const [pendingRange, setPendingRange] = createStore<Pending>({ anchor: undefined, hover: undefined });
  const [focused, writeFocused] = createStore<{ date: PlainDate | undefined }>({ date: undefined });
  const [request, setRequest] = createSignal<FocusRequest>({ key: "", count: 0 });
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  // `value` is often read from an answer that can fail: a failure there is the app's to show, not the calendar's.
  // `null` is a controlled "nothing"; undefined leaves the calendar uncontrolled.
  const safe: CalendarCoreProps = createSafeProps();
  guardProps(() => safe, props, ["value", "disabled"], ["disabled"]);
  const given = createMemo(() => safe.value);
  const isControlled = createMemo(() => given() !== undefined);
  const selectedDate = createMemo(() =>
    isRange() ? undefined : isControlled() ? (given() ?? undefined) : held.date,
  );
  const startDate = createMemo(() =>
    isRange() ? (isControlled() ? given()?.start : held.start) : undefined,
  );
  const endDate = createMemo(() => (isRange() ? (isControlled() ? given()?.end : held.end) : undefined));
  const selectedRange = createMemo(() =>
    startDate() !== undefined && endDate() !== undefined ? { start: startDate(), end: endDate() } : undefined,
  );
  // The value as strings: what is compared, submitted and given to a Field (effects compare by content).
  const valueKey = createMemo(() =>
    isRange() ? rangeKey(startDate(), endDate()) : dateToString(selectedDate()),
  );
  const locale = createMemo(() => latest(() => props().locale));
  const firstDay = createMemo(() => latest(() => props().firstDayOfWeek));
  const isFixed = createMemo(() => latest(() => props().fixedWeeks) ?? false);
  const count = createMemo(() => latest(() => props().numberOfMonths) ?? 1);
  const minDate = createMemo(() => latest(() => props().min));
  const maxDate = createMemo(() => latest(() => props().max));
  const unavailable = createMemo(() => latest(() => props().isDateUnavailable));
  const isDisabled = createMemo(() => (latest(() => safe.disabled) ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => latest(() => props().readOnly) ?? false);
  const isRequired = createMemo(() => latest(() => props().required) ?? false);
  const contiguous = createMemo(() => !(latest(() => props().allowsNonContiguousRanges) ?? false));
  const showWeeks = createMemo(() => latest(() => props().showWeekNumbers) ?? false);
  const weekLabel = createMemo(() => latest(() => props().weekNumberLabel) ?? "Week");
  const todayDate = createMemo(
    () =>
      latest(() => props().today) ??
      today(
        latest(() => props().timeZone),
        undefined,
      ),
  );
  const [view, setView] = createStore<{ month: PlainYearMonth }>(
    untrack(() => ({
      month: untrack(
        () => props().defaultMonth ?? (selectedDate() ?? startDate() ?? todayDate()).toPlainYearMonth(),
      ),
    })),
  );
  const firstMonth = createMemo(() => props().month ?? view.month);
  // An equation that reads a `latest` value and a source an action writes runs twice per action, the second time
  // new but equal: one that makes an object or a Temporal value is read whole through `latest`, which runs it once
  // (UNSTABLE_MEMO_OUTPUT otherwise, after four page turns in a row).
  const months = createMemo(() => latest(() => visibleMonths(firstMonth(), count(), locale())));
  const lastMonth = createMemo(() => latest(() => firstMonth().add({ months: count() - 1 })));
  const canPrevious = createMemo(
    () => !isDisabled() && isMonthInRange(firstMonth().subtract({ months: 1 }), minDate(), maxDate()),
  );
  const canNext = createMemo(
    () => !isDisabled() && isMonthInRange(lastMonth().add({ months: 1 }), minDate(), maxDate()),
  );
  const weekdays = createMemo(() => weekdayNames(locale(), "short", firstDay()));
  // Focus may rest on an unavailable day, never outside [min, max]; selection refuses both.
  const focusLimits = createMemo(() => ({ min: minDate(), max: maxDate() }));
  const selectLimits = createMemo(() => ({ min: minDate(), max: maxDate(), isDisabled: unavailable() }));
  // A string, not the date: an equation that makes a new Temporal object on every move never settles
  // (UNSTABLE_MEMO_OUTPUT: two Temporal objects have no fields to tell them apart).
  const focusKey = createMemo(() =>
    tabStopDate(
      firstMonth(),
      count(),
      focused.date,
      selectedDate() ?? startDate(),
      todayDate(),
      focusLimits(),
    ).toString(),
  );
  const isPending = createMemo(() => pendingRange.anchor !== undefined);
  const previewed = createMemo(() => previewRange(pendingRange.anchor, pendingRange.hover, selectedRange()));
  // A preview across an unavailable day can't be completed: only its first day shows.
  const anchorOnly = createMemo(() => normalizeRange(pendingRange.anchor, pendingRange.anchor));
  const allowedPreview = createMemo(() =>
    isPending() && contiguous() && rangeHasDisabledDate(previewed(), selectLimits())
      ? anchorOnly()
      : previewed(),
  );
  const highlighted = createMemo(() => (isRange() ? allowedPreview() : undefined));
  createDayFocus(element, request);
  const shouldAutoFocus = createMemo(() => latest(() => props().autoFocus) ?? false);
  // Disabled while a day had focus (`disabled={pending? saving}`), the day takes focus back when re-enabled.
  createFocusKeeper(element, isDisabled);
  // Forms. The first input isn't `type="hidden"` (a Field validates it, `required`), so a form reset empties it:
  // its value is written back.
  const inputName = createMemo(() => latest(() => props().name) ?? f()?.name);
  const startName = createMemo(
    () => latest(() => props().startName) ?? (inputName() === undefined ? undefined : `${inputName()}-start`),
  );
  const endName = createMemo(
    () => latest(() => props().endName) ?? (inputName() === undefined ? undefined : `${inputName()}-end`),
  );
  const hasInputs = createMemo(() =>
    isRange()
      ? startName() !== undefined || endName() !== undefined || f() !== undefined
      : inputName() !== undefined || f() !== undefined,
  );
  const initialDate = createMemo(() => untrack(() => selectedDate()));
  const initialStart = createMemo(() => untrack(() => startDate()));
  const initialEnd = createMemo(() => untrack(() => endDate()));
  const fieldValue = createMemo(() =>
    isRange()
      ? valueKey() === ""
        ? null
        : { start: dateToString(startDate()), end: dateToString(endDate()) }
      : valueKey() === ""
        ? null
        : valueKey(),
  );
  createFormReset(element, reset);
  const setElement = createRef(writeElement);
  // Read through `latest` whole: a plain object below `latest` reads runs twice per action, the second time new
  // but equal, and every part below would run again (UNSTABLE_MEMO_OUTPUT, ../../.claude/skills/bisque-components/
  // references/language-notes.md).
  const self = createFields(
    createMemo(() =>
      latest(() => ({
        mode: mode,
        locale: locale(),
        months: months(),
        month: firstMonth(),
        weekdays: weekdays(),
        firstDayOfWeek: firstDay(),
        fixedWeeks: isFixed(),
        showWeekNumbers: showWeeks(),
        weekNumberLabel: weekLabel(),
        min: minDate(),
        max: maxDate(),
        isDateUnavailable: unavailable(),
        disabled: isDisabled(),
        readOnly: isReadOnly(),
        today: todayDate(),
        value: selectedDate(),
        range: selectedRange(),
        highlighted: highlighted(),
        pending: isPending(),
        focusKey: focusKey(),
        canGoPrevious: canPrevious(),
        canGoNext: canNext(),
        selectDate: selectDate,
        focusDate: focusDate,
        focusGrid: focusGrid,
        setFocused: setFocused,
        hoverDate: hoverDate,
        keyDown: keyDown,
        setMonth: setMonth,
        turnPage: turnPage,
        cancelRange: cancelRange,
      })),
    ),
  );
  const inField = fieldGroupProps(f);
  const own = createMemo(() =>
    latest(() =>
      mergeProps(inField(), {
        role: "group",
        "data-disabled": isDisabled() ? "" : undefined,
        "data-readonly": isReadOnly() ? "" : undefined,
        "data-range": isRange() ? "" : undefined,
        "data-pending": isPending() ? "" : undefined,
        ref: setElement,
      }),
    ),
  );
  const inputs = createMemo(() =>
    latest(() => ({
      show: hasInputs(),
      name: inputName(),
      startName: startName(),
      endName: endName(),
      value: valueKey(),
      start: startDate() === undefined ? "" : dateToString(startDate()),
      end: endDate() === undefined ? "" : dateToString(endDate()),
      required: isRequired(),
      disabled: isDisabled(),
    })),
  );
  const state = createMemo(() => latest(() => ({ context: self(), root: own(), inputs: inputs() })));
  watch(
    () => [shouldAutoFocus()] as const,
    ([$0]) => {
      if ($0) {
        focusOnOpen();
      }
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
  return state;
}

// A calendar for picking one day. Label it with `aria-label` or `aria-labelledby`, or put it in a FieldRoot.
export function CalendarRoot(props: CalendarRootProps) {
  const writeInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const f = useContext(field);
  const [input, setInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const state = calendarRootState(
    () => props,
    f,
    input,
    () => undefined,
    "single",
  );
  const self = createMemo(() => state().context);
  const safe: CalendarRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const own = createMemo(() => state().root);
  const inputs = createMemo(() => state().inputs);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "onSelectionComplete",
        "name",
        "month",
        "defaultMonth",
        "onMonthChange",
        "min",
        "max",
        "isDateUnavailable",
        "disabled",
        "readOnly",
        "required",
        "locale",
        "firstDayOfWeek",
        "fixedWeeks",
        "numberOfMonths",
        "timeZone",
        "today",
        "autoFocus",
        "showWeekNumbers",
        "weekNumberLabel",
      ]),
    ),
  );
  return (
    <CalendarProvider value={self}>
      <div {...merged()}>
        {safe.children}
        <input
          hidden
          aria-hidden="true"
          tabindex="-1"
          name={inputs().name}
          value={inputs().value}
          required={inputs().show && inputs().required}
          disabled={inputs().disabled}
          ref={writeInput}
        />
      </div>
    </CalendarProvider>
  );
}

// A calendar for picking a range of days: the first press sets its start, the second its end.
export function RangeCalendarRoot(props: RangeCalendarRootProps) {
  const writeInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const writeEndInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setEndInput(element);
  });
  const f = useContext(field);
  const [input, setInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const [endInput, setEndInput] = createSignal<HTMLInputElement | undefined>(undefined);
  const state = calendarRootState(() => props, f, input, endInput, "range");
  const self = createMemo(() => state().context);
  const safe: RangeCalendarRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const own = createMemo(() => state().root);
  const inputs = createMemo(() => state().inputs);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "onSelectionComplete",
        "allowsNonContiguousRanges",
        "name",
        "startName",
        "endName",
        "month",
        "defaultMonth",
        "onMonthChange",
        "min",
        "max",
        "isDateUnavailable",
        "disabled",
        "readOnly",
        "required",
        "locale",
        "firstDayOfWeek",
        "fixedWeeks",
        "numberOfMonths",
        "timeZone",
        "today",
        "autoFocus",
        "showWeekNumbers",
        "weekNumberLabel",
      ]),
    ),
  );
  return (
    <CalendarProvider value={self}>
      <div {...merged()}>
        {safe.children}
        <input
          hidden
          aria-hidden="true"
          tabindex="-1"
          name={inputs().startName}
          value={inputs().start}
          required={inputs().show && inputs().required}
          disabled={inputs().disabled}
          ref={writeInput}
        />
        <input
          type="hidden"
          name={inputs().endName}
          value={inputs().end}
          disabled={inputs().disabled}
          ref={writeEndInput}
        />
      </div>
    </CalendarProvider>
  );
}

// ---- Header ----
export type CalendarMonthLabelOptions = {
  // Which visible month: 0 for the first. Default: 0.
  offset?: number;
};

// The visible month's name, "November 2026", as a polite live region: turning the page announces the new month.
export function calendarMonthLabel(
  c: Accessor<CalendarContext>,
  o: Accessor<CalendarMonthLabelOptions>,
): Accessor<PartProps> {
  const m = createMemo(() => c().months[o().offset ?? 0] ?? c().months[0]);
  return createMemo<PartProps>(() => ({
    "aria-live": "polite",
    "aria-atomic": "true",
    "data-month": m().key,
  }));
}

export type CalendarMonthLabelProps = { offset?: number } & SpanProps;

export function CalendarMonthLabel(props: CalendarMonthLabelProps) {
  const offset = createMemo(() => props.offset);
  const children = createMemo(() => props.children);
  const c = useContext(calendar);
  const m = createMemo(() => c().months[offset() ?? 0] ?? c().months[0]);
  const label = createMemo(() => m().label);
  const own = calendarMonthLabel(
    c,
    createMemo(() => ({ offset: offset() })),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["offset"])));
  return (
    <span {...merged()}>
      <Show when={isEmptyView(children())} fallback={<>{children()}</>}>
        {label()}
      </Show>
    </span>
  );
}

// Shared by the previous and next buttons: turns a page, disabled where that page would hold no day in
// [min, max]. Labelled "Previous month" / "Next month"; pass `aria-label` to translate.
function calendarStep(c: Accessor<CalendarContext>, delta: Accessor<number>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().turnPage(delta());
  });
  const isDisabled = createMemo(() => (delta() < 0 ? !c().canGoPrevious : !c().canGoNext));
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-label": delta() < 0 ? "Previous month" : "Next month",
    disabled: isDisabled() ? true : undefined,
    onClick: press,
  }));
}

export function calendarPreviousMonth(c: Accessor<CalendarContext>): Accessor<PartProps> {
  const step = calendarStep(
    c,
    createMemo(() => -1),
  );
  return step;
}

export function calendarNextMonth(c: Accessor<CalendarContext>): Accessor<PartProps> {
  const step = calendarStep(c, () => 1);
  return step;
}

export function CalendarPreviousMonth(props: ButtonProps) {
  const c = useContext(calendar);
  const own = calendarPreviousMonth(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export function CalendarNextMonth(props: ButtonProps) {
  const c = useContext(calendar);
  const own = calendarNextMonth(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// Native <select>s: the browser gives the list, the keyboard and the styling hooks. Each sets the first visible
// month; a month or year with no day in [min, max] is a disabled option. Labelled "Month" / "Year"; pass
// `aria-label` to translate.
function findOption(options: CalendarOption[], key: string): CalendarOption | undefined {
  return options.find((option) => option.key === key);
}

export function calendarMonthSelect(c: Accessor<CalendarContext>): Accessor<PartProps> {
  const change = action(function* (
    event: Event & { currentTarget: HTMLSelectElement },
  ): Generator<unknown, void, any> {
    const option = findOption(
      monthOptions(c().month, c().locale, c().min, c().max),
      event.currentTarget.value,
    );
    if (option !== undefined) {
      c().setMonth(option.value);
    }
  });
  const isDisabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() => ({
    "aria-label": "Month",
    disabled: isDisabled() ? true : undefined,
    onChange: change,
  }));
}

export function calendarYearSelect(c: Accessor<CalendarContext>): Accessor<PartProps> {
  const change = action(function* (
    event: Event & { currentTarget: HTMLSelectElement },
  ): Generator<unknown, void, any> {
    const option = findOption(
      yearOptions(c().month, c().locale, c().min, c().max),
      event.currentTarget.value,
    );
    if (option !== undefined) {
      c().setMonth(option.value);
    }
  });
  const isDisabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() => ({
    "aria-label": "Year",
    disabled: isDisabled() ? true : undefined,
    onChange: change,
  }));
}

export function CalendarMonthSelect(props: SelectElementProps) {
  const c = useContext(calendar);
  const shown = createMemo(() => c().month);
  const loc = createMemo(() => c().locale);
  const low = createMemo(() => c().min);
  const high = createMemo(() => c().max);
  const optionsNow = createMemo(() => monthOptions(shown(), loc(), low(), high()));
  const options = createProjection(() => optionsNow(), [], { key: "key" });
  const current = createMemo(() => c().month.toString());
  const own = calendarMonthSelect(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <select {...merged()}>
      <For each={options}>
        {(option) => (
          <option value={option.key} disabled={option.disabled} selected={option.key === current()}>
            {option.label}
          </option>
        )}
      </For>
    </select>
  );
}

export function CalendarYearSelect(props: SelectElementProps) {
  const c = useContext(calendar);
  const shown = createMemo(() => c().month);
  const loc = createMemo(() => c().locale);
  const low = createMemo(() => c().min);
  const high = createMemo(() => c().max);
  const optionsNow = createMemo(() => yearOptions(shown(), loc(), low(), high()));
  const options = createProjection(() => optionsNow(), [], { key: "key" });
  const current = createMemo(() => c().month.toString());
  const own = calendarYearSelect(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <select {...merged()}>
      <For each={options}>
        {(option) => (
          <option value={option.key} disabled={option.disabled} selected={option.key === current()}>
            {option.label}
          </option>
        )}
      </For>
    </select>
  );
}

// ---- Grid ----
export type CalendarGridContext = {
  // The month this grid shows.
  month: PlainYearMonth;
  offset: number;
  // Its rows; each day has a stable `key` (its ISO string). Loop over them with keyed equations.
  weeks: CalendarWeek[];
};

export const calendarGridState = createContext<Accessor<CalendarGridContext>>();

export type CalendarGridOptions = {
  // Which visible month: 0 for the first. Default: 0.
  offset?: number;
};

// The month's grid. Named by the month ("November 2026"); `aria-multiselectable` for a range.
export function calendarGrid(
  c: Accessor<CalendarContext>,
  o: Accessor<CalendarGridOptions>,
): Accessor<PartProps> {
  // Each field through an equation of its own, so the object is rebuilt only when one of them changed.
  const m = createMemo(() => c().months[o().offset ?? 0] ?? c().months[0]);
  const isRange = createMemo(() => c().mode === "range");
  const isDisabled = createMemo(() => c().disabled);
  const isReadOnly = createMemo(() => c().readOnly);
  return createMemo<PartProps>(() => ({
    role: "grid",
    "aria-label": m().label,
    "aria-multiselectable": isRange() ? "true" : undefined,
    "aria-disabled": isDisabled() ? "true" : undefined,
    "aria-readonly": isReadOnly() ? "true" : undefined,
    "data-month": m().key,
    "data-disabled": isDisabled() ? "" : undefined,
  }));
}

export type CalendarGridProps = { offset?: number } & TableProps;

export function CalendarGrid(props: CalendarGridProps) {
  const c = useContext(calendar);
  const m = createMemo(() => c().months[props.offset ?? 0] ?? c().months[0]);
  const shown = createMemo(() => m().value);
  const monthKey = createMemo(() => m().key);
  // Each field of the context through an equation of its own: the context is a new object on every focus move, and
  // an equation that read it directly would lay the month out again each time, new but equal.
  const loc = createMemo(() => c().locale);
  const first = createMemo(() => c().firstDayOfWeek);
  const fixed = createMemo(() => c().fixedWeeks);
  // Keyed by month too: a week shared by two months (its days outside one of them) is a different row in each.
  const weeks = createMemo(() =>
    monthGrid(shown(), { locale: loc(), firstDayOfWeek: first(), fixedWeeks: fixed() }).map((week) => ({
      ...week,
      key: `${monthKey()}/${week.key}`,
    })),
  );
  const own = calendarGrid(
    c,
    createMemo(() => ({ offset: props.offset })),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["offset"])));
  return (
    <CalendarGridStateProvider
      value={createMemo(() => ({ month: shown(), offset: m().offset, weeks: weeks() }))}
    >
      <table {...merged()}>{props.children}</table>
    </CalendarGridStateProvider>
  );
}

export type CalendarGridHeaderProps = {
  // How the weekdays are written: "narrow" (M), "short" (Mon) or "long" (Monday). Default: "short".
  format?: "narrow" | "short" | "long";
} & TableSectionProps;

// The row of weekday names: a <thead> with a CalendarGridHeaderCell per day.
export function CalendarGridHeader(props: CalendarGridHeaderProps) {
  const c = useContext(calendar);
  const loc = createMemo(() => c().locale);
  const first = createMemo(() => c().firstDayOfWeek);
  const namesNow = createMemo(() => weekdayNames(loc(), props.format ?? "short", first()));
  const names = createProjection(() => namesNow(), [], { key: "dayOfWeek" });
  const showWeeks = createMemo(() => c().showWeekNumbers);
  const weekLabel = createMemo(() => c().weekNumberLabel);
  const merged = createMemo(() => latest(() => mergePropsExcept({}, props, ["format"])));
  return (
    <thead {...merged()}>
      <tr>
        <Show when={showWeeks()}>
          <th scope="col" aria-label={weekLabel()} data-week-number="">
            {weekLabel()}
          </th>
        </Show>
        <For each={names}>{(weekday) => <CalendarGridHeaderCell weekday={weekday} />}</For>
      </tr>
    </thead>
  );
}

// A weekday's column header: shows the name it is given, named with the long one (`abbr` and `aria-label`).
export function calendarGridHeaderCell(weekday: Accessor<WeekdayName>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    scope: "col",
    abbr: weekday().name,
    "aria-label": weekday().name,
    "data-weekday": weekday().dayOfWeek,
  }));
}

export type CalendarGridHeaderCellProps = { weekday: WeekdayName } & TableHeaderCellProps;

export function CalendarGridHeaderCell(props: CalendarGridHeaderCellProps) {
  const weekday = createMemo(() => props.weekday);
  const children = createMemo(() => props.children);
  const label = createMemo(() => weekday().label);
  const own = calendarGridHeaderCell(weekday);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["weekday"])));
  return (
    <th {...merged()}>
      <Show when={isEmptyView(children())} fallback={<>{children()}</>}>
        {label()}
      </Show>
    </th>
  );
}

// The weeks of the month: a <tbody> with a row per week, a CalendarDayCell and CalendarDay per day, and a
// CalendarWeekNumber first when the root has `showWeekNumbers`.
export function CalendarGridBody(props: TableSectionProps) {
  const c = useContext(calendar);
  const g = useContext(calendarGridState);
  const weeksNow = createMemo(() => g().weeks);
  const weeks = createProjection(() => weeksNow(), [], { key: "key" });
  const showWeeks = createMemo(() => c().showWeekNumbers);
  const merged = createMemo(() => latest(() => mergeProps({}, props)));
  return (
    <tbody {...merged()}>
      <For each={weeks}>
        {(week) => {
          const daysNow = createMemo(() => week.days);
          const days = createProjection(() => daysNow(), [], { key: "key" });
          return (
            <tr>
              <Show when={showWeeks()}>
                <CalendarWeekNumber week={week} />
              </Show>
              <For each={days}>
                {(day) => (
                  <CalendarDayCell day={day}>
                    <CalendarDay />
                  </CalendarDayCell>
                )}
              </For>
            </tr>
          );
        }}
      </For>
    </tbody>
  );
}

// A row header with the week's ISO number, named "Week 47" (the root's `weekNumberLabel` and the number).
export function calendarWeekNumber(
  c: Accessor<CalendarContext>,
  week: Accessor<CalendarWeek>,
): Accessor<PartProps> {
  const label = createMemo(() => `${c().weekNumberLabel} ${formatWeekNumber(week().weekNumber, c().locale)}`);
  return createMemo<PartProps>(() => ({ scope: "row", "aria-label": label(), "data-week-number": "" }));
}

export type CalendarWeekNumberProps = { week: CalendarWeek } & TableHeaderCellProps;

export function CalendarWeekNumber(props: CalendarWeekNumberProps) {
  const week = createMemo(() => props.week);
  const children = createMemo(() => props.children);
  const c = useContext(calendar);
  const n = createMemo(() => formatWeekNumber(week().weekNumber, c().locale));
  const own = calendarWeekNumber(c, week);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["week"])));
  return (
    <th {...merged()}>
      <Show when={isEmptyView(children())} fallback={<>{children()}</>}>
        {n()}
      </Show>
    </th>
  );
}

// ---- Days ----

// Everything about one day of a grid, for its cell and its button (and a custom part: `use calendarCell`).
export type CalendarDayState = {
  date: PlainDate;
  key: string;
  // The day's full name, "Tuesday, November 17, 2026": the button's accessible name.
  label: string;
  selected: boolean;
  today: boolean;
  outsideMonth: boolean;
  // `isDateUnavailable` says so: focusable, not selectable.
  unavailable: boolean;
  // Outside [min, max], or the calendar is disabled: neither focusable nor selectable.
  disabled: boolean;
  weekend: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  rangeMiddle: boolean;
  // Highlighted as part of a range under way.
  preview: boolean;
  // The grid's one Tab stop.
  tabStop: boolean;
};

export const calendarCell = createContext<Accessor<CalendarDayState>>();

// One day's state. Each value is an equation of its own, so a focus move changes only the days it concerns.
export function calendarDayState(
  c: Accessor<CalendarContext>,
  day: Accessor<CalendarDay>,
): Accessor<CalendarDayState> {
  const date = createMemo(() => day().date);
  const inMonth = createMemo(() => !day().outsideMonth);
  const isRange = createMemo(() => c().mode === "range");
  const span = createMemo(() => c().highlighted);
  const isDisabled = createMemo(() => c().disabled || !isDateInRange(date(), c().min, c().max));
  const check = createMemo(() => c().isDateUnavailable);
  const isUnavailable = createMemo(() => !isDisabled() && check() !== undefined && check()!(date()));
  const isToday = createMemo(() => isSameDay(date(), c().today));
  const isWeekendDay = createMemo(() => isWeekend(date(), c().locale));
  const starts = createMemo(() => inMonth() && isRange() && isRangeStart(date(), span()));
  const ends = createMemo(() => inMonth() && isRange() && isRangeEnd(date(), span()));
  const within = createMemo(() => inMonth() && isRange() && isInRange(date(), span()));
  const isSelected = createMemo(() => inMonth() && (isRange() ? within() : isSameDay(date(), c().value)));
  const isPreview = createMemo(() => within() && c().pending);
  const isTabStop = createMemo(() => inMonth() && !isDisabled() && day().key === c().focusKey);
  const label = createMemo(() => formatDayLabel(date(), c().locale));
  // Read whole through `latest`: below the context's `latest`, a plain object runs twice per change of the owner's
  // value, new but equal (UNSTABLE_MEMO_OUTPUT under an optimistic save).
  const state = createMemo(() =>
    latest(() => ({
      date: date(),
      key: day().key,
      label: label(),
      selected: isSelected(),
      today: isToday(),
      outsideMonth: !inMonth(),
      unavailable: isUnavailable(),
      disabled: isDisabled(),
      weekend: isWeekendDay(),
      rangeStart: starts(),
      rangeEnd: ends(),
      rangeMiddle: within() && !starts() && !ends(),
      preview: isPreview(),
      tabStop: isTabStop(),
    })),
  );
  return state;
}

// The state hooks a day's cell and button share. Each field through an equation of its own: the day's state is a
// new object whenever any field changes (the Tab stop moving), and these hooks change far less often.
function dayAttributes(s: Accessor<CalendarDayState>): Accessor<PartProps> {
  const isSelected = createMemo(() => s().selected);
  const isToday = createMemo(() => s().today);
  const isOutside = createMemo(() => s().outsideMonth);
  const isUnavailable = createMemo(() => s().unavailable);
  const isDisabled = createMemo(() => s().disabled || s().outsideMonth);
  const onWeekend = createMemo(() => s().weekend);
  const starts = createMemo(() => s().rangeStart);
  const ends = createMemo(() => s().rangeEnd);
  const middle = createMemo(() => s().rangeMiddle);
  const isPreview = createMemo(() => s().preview);
  const attrs = createMemo(() =>
    latest(() => ({
      "data-selected": isSelected() ? "" : undefined,
      "data-today": isToday() ? "" : undefined,
      "data-outside-month": isOutside() ? "" : undefined,
      "data-unavailable": isUnavailable() ? "" : undefined,
      "data-disabled": isDisabled() ? "" : undefined,
      "data-weekend": onWeekend() ? "" : undefined,
      "data-range-start": starts() ? "" : undefined,
      "data-range-end": ends() ? "" : undefined,
      "data-range-middle": middle() ? "" : undefined,
      "data-range-preview": isPreview() ? "" : undefined,
    })),
  );
  return attrs;
}

// A day's grid cell: `aria-selected` (for a day of this month) and the day's state hooks.
export function calendarDayCell(s: Accessor<CalendarDayState>): Accessor<PartProps> {
  const attrs = dayAttributes(s);
  const selected = createMemo(() => (s().outsideMonth ? undefined : s().selected ? "true" : "false"));
  return createMemo<PartProps>(() =>
    latest(() => ({ role: "gridcell", "aria-selected": selected(), ...attrs() })),
  );
}

export type CalendarDayCellProps = { day: CalendarDay } & TableCellProps;

// Provides the day's state to the CalendarDay inside it (and to a custom part, `use calendarCell`).
export function CalendarDayCell(props: CalendarDayCellProps) {
  const c = useContext(calendar);
  const s = calendarDayState(
    c,
    createMemo(() => props.day),
  );
  const own = calendarDayCell(s);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["day"])));
  return (
    <CalendarCellProvider value={s}>
      <td {...merged()}>{props.children}</td>
    </CalendarCellProvider>
  );
}

// A day's button: presses select it, the arrow keys and the rest move focus (handled on the button, so keys typed
// elsewhere are left alone). Named with the full date; `aria-current="date"` for today; `data-date` is its ISO key.
export function calendarDay(
  c: Accessor<CalendarContext>,
  s: Accessor<CalendarDayState>,
): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().selectDate(s().date);
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    c().setFocused(s().date);
  });
  const enter = action(function* (): Generator<unknown, void, any> {
    c().hoverDate(s().date);
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    c().keyDown(event, s().date);
  });
  const attrs = dayAttributes(s);
  const isTabStop = createMemo(() => s().tabStop);
  const isInert = createMemo(() => s().disabled || s().outsideMonth);
  const isOutside = createMemo(() => s().outsideMonth);
  const label = createMemo(() => s().label);
  const isToday = createMemo(() => s().today);
  const isUnavailable = createMemo(() => s().unavailable);
  const key = createMemo(() => s().key);
  return createMemo<PartProps>(() =>
    latest(() => ({
      type: "button",
      tabindex: isTabStop() ? 0 : -1,
      disabled: isInert() ? true : undefined,
      "aria-hidden": isOutside() ? "true" : undefined,
      "aria-label": label(),
      "aria-current": isToday() ? "date" : undefined,
      "aria-disabled": isUnavailable() ? "true" : undefined,
      "data-date": key(),
      ...attrs(),
      onClick: press,
      onFocus: focus,
      onPointerEnter: enter,
      onKeyDown: keyDown,
    })),
  );
}

// Shows the day of the month in the locale's digits, unless given children.
export function CalendarDay(props: ButtonProps) {
  const children = createMemo(() => props.children);
  const c = useContext(calendar);
  const s = useContext(calendarCell);
  const number = createMemo(() => formatDayNumber(s().date, c().locale));
  const own = calendarDay(c, s);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <button {...merged()}>
      <Show when={isEmptyView(children())} fallback={<>{children()}</>}>
        {number()}
      </Show>
    </button>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const CalendarProvider = calendar;
const CalendarGridStateProvider = calendarGridState;
const CalendarCellProvider = calendarCell;
