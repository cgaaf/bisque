// Generated from src/slider/slider.rx: change that.

import {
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
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import {
  isRangeValue,
  sliderValues,
  formatSliderValue,
  valueToPercent,
  sameValues,
  hasMinDistance,
  moveThumb,
  thumbKeyValue,
  createSliderPointer,
} from "../../src/internal/impl/slider.ts";
import { field, type FieldContext, fieldControlProps, fieldStateAttributes } from "../field/context.tsx";
import { type DivProps, type OutputProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type SliderOrientation = "horizontal" | "vertical";

// What changed the value: a press on the track, a drag, a key on a thumb, or the thumb's native range input
// (assistive technology, autofill).
export type SliderChangeReason = "track-press" | "drag" | "keyboard" | "input-change";

export type SliderChangeDetails = { reason: SliderChangeReason; activeThumbIndex: number };

export type SliderCommitDetails = { reason: SliderChangeReason };

export type SliderContext = {
  // The thumbs' values, clamped and sorted: one entry for a single-value slider.
  values: number[];
  // Each value formatted with `format` and `locale`.
  formatted: string[];
  // The value is an array (a range with a thumb per entry).
  range: boolean;
  min: number;
  max: number;
  step: number;
  largeStep: number;
  minStepsBetweenValues: number;
  orientation: SliderOrientation;
  disabled: boolean;
  // A pointer is pressing the control or dragging a thumb.
  dragging: boolean;
  // The thumb whose input has focus, else -1; and the last one that had it.
  activeThumb: number;
  lastUsedThumb: number;
  // Thumb `i`'s range input has the id `${inputIdPrefix}-${i}` (thumb 0 takes the field's control id in a field).
  inputIdPrefix: string;
  name: string | undefined;
  form: string | undefined;
  locale: string | string[] | undefined;
  format: Intl.NumberFormatOptions | undefined;
  // What labels the thumbs' inputs when they have no `aria-label`: the root's `aria-labelledby`, else the field's
  // label.
  labelledBy: string | undefined;
  field: FieldContext | undefined;
  setControl: (element: HTMLElement) => void;
  setActiveThumb: (index: number) => void;
  changeThumb: (index: number, value: number, reason: "keyboard" | "input-change") => void;
};

export const slider = createContext<Accessor<SliderContext>>();

export type SliderRootProps = {
  // A number for one thumb, an array for a range with a thumb per entry.
  value?: number | number[];
  defaultValue?: number | number[];
  // Every change, while dragging too. `value` is a number or an array, as `value`/`defaultValue` is.
  onValueChange?: (value: number | number[], details: SliderChangeDetails) => void;
  // When a change is final: on pointer release, and on each key press.
  onValueCommitted?: (value: number | number[], details: SliderCommitDetails) => void;
  // Default 0 and 100.
  min?: number;
  max?: number;
  // The values are multiples of `step` from `min`. Default 1.
  step?: number;
  // Page Up/Down and Shift+arrow. Default 10.
  largeStep?: number;
  // How many steps apart a range's thumbs must stay. Default 0.
  minStepsBetweenValues?: number;
  orientation?: SliderOrientation;
  disabled?: boolean;
  // With a name (or inside a named FieldRoot), each thumb's range input submits its value with the form.
  name?: string;
  form?: string;
  // How SliderValue shows the values and the thumbs announce them.
  format?: Intl.NumberFormatOptions;
  locale?: string | string[];
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue" | "onChange">;

// The state attributes every part carries.
function sliderState(c: Accessor<SliderContext>): Accessor<PartProps> {
  const attrs = fieldStateAttributes(createMemo(() => c().field?.state));
  return createMemo<PartProps>(() => ({
    ...attrs(),
    "data-orientation": c().orientation,
    "data-disabled": c().disabled ? "" : undefined,
    "data-dragging": c().dragging ? "" : undefined,
  }));
}

export function SliderRoot(props: SliderRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that moves this slider: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the thumb would be held with it.
  const emit = action(function* (
    next: number[],
    thumb: number,
    reason: SliderChangeReason,
  ): Generator<unknown, void, any> {
    const value = range() ? next : next[0];
    setDraft(next);
    setUncontrolled(value);
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(value, { reason: reason, activeThumbIndex: thumb });
      });
    }
  });
  const endDraft = action(function* (next: number[]): Generator<unknown, void, any> {
    // Tested through a local: narrowing `draft` itself would type the write below (rx-tsc).
    const shown = draft();
    if (shown !== undefined && sameValues(shown, next)) {
      setDraft(undefined);
    }
  });
  // Every change is followed by a commit (a key, a release, the input's own change). The draft is cleared in a
  // change of its own right after the owner's commit handler has run (a nested `onFlush`): by then an optimistic
  // owner's guess is showing, and an owner that waits for its server shows its own value until it writes the new
  // one. Never in the owner's change: a write there would join its hold, and the next drag's draft with it. A newer
  // draft is left for its own commit to clear.
  const commit = action(function* (
    next: number[],
    reason: SliderChangeReason,
  ): Generator<unknown, void, any> {
    const report = props.onValueCommitted;
    const value = range() ? next : next[0];
    onFlush(() => {
      if (report) {
        report(value, { reason: reason });
      }
      onFlush(() => {
        endDraft(next);
      });
    });
  });
  const pointerChange = action(function* (
    next: number[],
    thumb: number,
    reason: "track-press" | "drag",
  ): Generator<unknown, void, any> {
    emit(next, thumb, reason);
  });
  const pointerCommit = action(function* (
    next: number[],
    reason: "track-press" | "drag",
  ): Generator<unknown, void, any> {
    commit(next, reason);
  });
  const setDragging = action(function* (next: boolean): Generator<unknown, void, any> {
    writeDragging(next);
  });
  const changeThumb = action(function* (
    index: number,
    raw: number,
    reason: "keyboard" | "input-change",
  ): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    const next = moveThumb(values(), index, raw, low(), high());
    if (sameValues(next, values()) || !hasMinDistance(next, stepSize(), minSteps())) {
      return;
    }
    emit(next, index, reason);
    commit(next, reason);
  });
  const setActiveThumb = action(function* (index: number): Generator<unknown, void, any> {
    writeActiveThumb(index);
    if (index >= 0) {
      setLastUsedThumb(index);
    }
  });
  const setControl = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeControl(element);
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<number | number[]>(
    untrack(() => props.defaultValue ?? props.min ?? 0),
  );
  const [control, writeControl] = createSignal<HTMLElement | undefined>(undefined);
  const [dragging, writeDragging] = createSignal(false);
  const [activeThumb, writeActiveThumb] = createSignal(-1);
  const [lastUsedThumb, setLastUsedThumb] = createSignal(-1);
  // The values this slider moved to and is showing until its owner has answered the commit: while a drag goes on,
  // and after a commit until `onValueCommitted` has run. An owner that saves only what is committed (`value={saved}`,
  // written or guessed in `onValueCommitted`) leaves `value` where it was during the drag; the thumb follows the
  // pointer meanwhile, then shows what the owner decided: its guess, its new value, or its old one while its save is
  // out.
  const [draft, setDraft] = createSignal<number[] | undefined>(undefined);
  const low = createMemo(() => props.min ?? 0);
  const high = createMemo(() => props.max ?? 100);
  const stepSize = createMemo(() => props.step ?? 1);
  const minSteps = createMemo(() => props.minStepsBetweenValues ?? 0);
  // `value` and `disabled` are often read from an answer that can fail (`value={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the slider's.
  const safe: SliderRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => safe.disabled ?? false);
  const current = createMemo(() => givenValue() ?? uncontrolled());
  const range = createMemo(() => isRangeValue(current()));
  const values = createMemo(() => draft() ?? sliderValues(current(), low(), high()));
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const axis = createMemo(() => props.orientation ?? "horizontal");
  const formatted = createMemo(() => values().map((v) => formatSliderValue(v, props.locale, props.format)));
  const inputIdPrefix = createId("slider-input");
  const ownLabelledBy = createMemo(() => safe["aria-labelledby"]);
  const labelledBy = createMemo(() => (ownLabelledBy() ? `${ownLabelledBy()}` : f()?.labelId));
  const fieldValue = createMemo(() => (range() ? values() : values()[0]));
  createSliderPointer(
    control,
    createMemo(() => ({
      values: values(),
      min: low(),
      max: high(),
      step: stepSize(),
      minStepsBetweenValues: minSteps(),
      orientation: axis(),
      disabled: isDisabled(),
    })),
    pointerChange,
    pointerCommit,
    setDragging,
  );
  const self = createMemo(() => ({
    values: values(),
    formatted: formatted(),
    range: range(),
    min: low(),
    max: high(),
    step: stepSize(),
    largeStep: props.largeStep ?? 10,
    minStepsBetweenValues: minSteps(),
    orientation: axis(),
    disabled: isDisabled(),
    dragging: dragging(),
    activeThumb: activeThumb(),
    lastUsedThumb: lastUsedThumb(),
    inputIdPrefix: inputIdPrefix,
    name: props.name ?? f()?.name,
    form: props.form,
    locale: props.locale,
    format: props.format,
    labelledBy: labelledBy(),
    field: f(),
    setControl: setControl,
    setActiveThumb: setActiveThumb,
    changeThumb: changeThumb,
  }));
  const value = createMemo(() => safe.value);
  const state = sliderState(self);
  const own = createMemo(() => ({ role: "group", "aria-labelledby": f()?.labelId, ...state() }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "onValueCommitted",
        "min",
        "max",
        "step",
        "largeStep",
        "minStepsBetweenValues",
        "orientation",
        "disabled",
        "name",
        "form",
        "format",
        "locale",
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
    <SliderProvider value={self}>
      <div {...merged()}>{safe.children}</div>
    </SliderProvider>
  );
}

// The area that takes pointer presses: a press moves the nearest thumb there, then dragging moves it. Thumbs
// must be inside it.
export function sliderControl(c: Accessor<SliderContext>): Accessor<PartProps> {
  const state = sliderState(c);
  return createMemo<PartProps>(() => ({
    ...state(),
    style: { "touch-action": "none" },
    ref: c().setControl,
  }));
}

export function SliderControl(props: DivProps) {
  const c = useContext(slider);
  const own = sliderControl(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The rail the thumbs move along: they and the indicator are positioned within it (`position: relative`).
export function sliderTrack(c: Accessor<SliderContext>): Accessor<PartProps> {
  const state = sliderState(c);
  return createMemo<PartProps>(() => ({ ...state(), style: { position: "relative" } }));
}

export function SliderTrack(props: DivProps) {
  const c = useContext(slider);
  const own = sliderTrack(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The filled part of the track: from the start to the value, or between a range's first and last thumbs.
export function sliderIndicator(c: Accessor<SliderContext>): Accessor<PartProps> {
  const state = sliderState(c);
  const vertical = createMemo(() => c().orientation === "vertical");
  const start = createMemo(() => (c().range ? valueToPercent(c().values[0], c().min, c().max) : 0));
  const end = createMemo(() => valueToPercent(c().values[c().values.length - 1], c().min, c().max));
  return createMemo<PartProps>(() => ({
    ...state(),
    style: vertical()
      ? { position: "absolute", width: "inherit", bottom: `${start()}%`, height: `${end() - start()}%` }
      : {
          position: "relative",
          height: "inherit",
          "inset-inline-start": `${start()}%`,
          width: `${end() - start()}%`,
        },
  }));
}

export function SliderIndicator(props: DivProps) {
  const c = useContext(slider);
  const own = sliderIndicator(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The values, formatted (a range's joined with " – "), as an <output> for the thumbs' inputs. Not announced
// while it changes (`aria-live="off"`): the focused thumb announces its own value.
export function sliderValue(c: Accessor<SliderContext>): Accessor<PartProps> {
  const state = sliderState(c);
  const ids = createMemo(() =>
    c().values.map((v, i) =>
      i === 0 && c().field !== undefined ? c().field!.controlId : `${c().inputIdPrefix}-${i}`,
    ),
  );
  return createMemo<PartProps>(() => ({ ...state(), "aria-live": "off", for: ids().join(" ") }));
}

export function SliderValue(props: Omit<OutputProps, "children">) {
  const c = useContext(slider);
  const own = sliderValue(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <output {...merged()}>{c().formatted.join(" – ")}</output>;
}

export type SliderThumbProps = {
  // Which value this thumb shows: its position in the array for a range. Default: 0.
  index?: number;
  // Disables this thumb alone. Default: false.
  disabled?: boolean;
  // Name the thumb's input; for a range, `getAriaLabel(index)` names each thumb.
  "aria-label"?: string;
  getAriaLabel?: (index: number) => string;
  // The input's announced value, from the formatted value, the value and the thumb's index. Default: the
  // formatted value with a `format`; for a two-thumb range, "<value> start range" and "<value> end range".
  getAriaValueText?: (formattedValue: string, value: number, index: number) => string;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "aria-label">;

// The thumb is a positioned <div> around a visually hidden <input type="range">, which is what takes focus,
// carries the slider ARIA and submits the value. `index` picks the thumb's value.
export function sliderThumb(
  c: Accessor<SliderContext>,
  index: Accessor<number>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const state = sliderState(c);
  const vertical = createMemo(() => c().orientation === "vertical");
  const percent = createMemo(() => valueToPercent(c().values[index()] ?? c().min, c().min, c().max));
  // The thumb being dragged or focused stays above its neighbours, then the last one used.
  const layer = createMemo(() =>
    c().activeThumb === index() ? "2" : c().range && c().lastUsedThumb === index() ? "1" : undefined,
  );
  return createMemo<PartProps>(() => ({
    ...state(),
    "data-bisque-slider-thumb": "",
    "data-index": `${index()}`,
    "data-disabled": disabled() || c().disabled ? "" : undefined,
    style: vertical()
      ? {
          position: "absolute",
          bottom: `${percent()}%`,
          left: "50%",
          translate: "-50% 50%",
          "z-index": layer(),
        }
      : {
          position: "absolute",
          "inset-inline-start": `${percent()}%`,
          top: "50%",
          translate: "-50% -50%",
          "z-index": layer(),
        },
  }));
}

function defaultValueText(c: Accessor<SliderContext>, index: Accessor<number>): Accessor<string | undefined> {
  const text = createMemo(() => c().formatted[index()] ?? "");
  return createMemo<string | undefined>(() =>
    c().values.length === 2
      ? `${text()} ${index() === 0 ? "start" : "end"} range`
      : c().format !== undefined
        ? text()
        : undefined,
  );
}

// The thumb's range input. Inside a field, thumb 0's input is the field's control (FieldLabel's `for`).
export function sliderThumbInput(
  c: Accessor<SliderContext>,
  index: Accessor<number>,
  disabled: Accessor<boolean>,
  label: Accessor<string | undefined>,
  valueText: Accessor<string | undefined>,
): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.defaultPrevented) {
      return;
    }
    const next = thumbKeyValue(
      event.key,
      event.shiftKey,
      c().values,
      index(),
      c().min,
      c().max,
      c().step,
      c().largeStep,
      c().minStepsBetweenValues,
    );
    if (next === null) {
      return;
    }
    // The native range input would step itself as well.
    event.preventDefault();
    c().changeThumb(index(), next, "keyboard");
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().changeThumb(index(), event.currentTarget.valueAsNumber, "input-change");
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    c().setActiveThumb(index());
    if (index() !== 0 && c().field) {
      c().field!.setFocused(true);
    }
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    c().setActiveThumb(-1);
    if (index() !== 0 && c().field) {
      c().field!.setFocused(false);
    }
  });
  const writeInput = action(function* (input: HTMLInputElement): Generator<unknown, void, any> {
    setElement(input);
    if (inField()) {
      inField()!.setInput(input);
    }
  });
  const inField = createMemo(() => (index() === 0 ? c().field : undefined));
  const base = fieldControlProps(inField);
  const isDisabled = createMemo(() => disabled() || c().disabled);
  const value = createMemo(() => c().values[index()] ?? c().min);
  const fallbackText = defaultValueText(c, index);
  const [element, setElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setInput = createRef(writeInput);
  // Disabled while it had focus (`disabled={pending? setting}`), the thumb takes focus back when re-enabled.
  createFocusKeeper(element, isDisabled);
  const own = createMemo(() => ({
    type: "range",
    id: inField() ? undefined : `${c().inputIdPrefix}-${index()}`,
    name: c().name,
    form: c().form,
    min: c().min,
    max: c().max,
    step: c().step,
    value: `${value()}`,
    disabled: isDisabled() ? true : undefined,
    "aria-label": label(),
    "aria-labelledby": label() === undefined ? c().labelledBy : undefined,
    "aria-describedby": inField() === undefined ? c().field?.describedBy : undefined,
    "aria-invalid": inField() === undefined && c().field?.state.valid === false ? "true" : undefined,
    "aria-orientation": c().orientation,
    "aria-valuenow": value(),
    "aria-valuetext": valueText() ?? fallbackText(),
    style: {
      position: "absolute",
      width: "100%",
      height: "100%",
      margin: "-1px",
      padding: "0",
      border: "0",
      overflow: "hidden",
      clip: "rect(0 0 0 0)",
      "clip-path": "inset(50%)",
      "white-space": "nowrap",
    },
    onKeyDown: keyDown,
    onChange: change,
    onFocus: focus,
    onBlur: blur,
    ref: setInput,
  }));
  return createMemo<PartProps>(() => mergeProps(base(), own()));
}

export function SliderThumb(props: SliderThumbProps) {
  const c = useContext(slider);
  const index = createMemo(() => (props.index === undefined ? 0 : props.index));
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const getAriaLabel = createMemo(() => props.getAriaLabel);
  const getAriaValueText = createMemo(() => props.getAriaValueText);
  const others = omit(props, "index", "disabled", "getAriaLabel", "getAriaValueText", "children");
  // These belong on the input, which has the slider role, not on the thumb's <div>.
  const rest = createMemo(() => ({
    ...others,
    "aria-label": undefined,
    "aria-labelledby": undefined,
    "aria-describedby": undefined,
    "aria-valuetext": undefined,
  }));
  const inputAria = createMemo(() => ({
    "aria-labelledby": latest(() => props["aria-labelledby"]),
    "aria-describedby": latest(() => props["aria-describedby"]),
  }));
  const ownValueText = createMemo(() => latest(() => props["aria-valuetext"]));
  const label = createMemo(() =>
    getAriaLabel() ? getAriaLabel()!(latest(() => index())) : latest(() => props["aria-label"]),
  );
  const valueText = createMemo(() =>
    getAriaValueText()
      ? getAriaValueText()!(
          c().formatted[latest(() => index())] ?? "",
          c().values[latest(() => index())] ?? c().min,
          latest(() => index()),
        )
      : ownValueText()
        ? `${ownValueText()}`
        : undefined,
  );
  const own = sliderThumb(
    c,
    createMemo(() => latest(() => index())),
    createMemo(() => latest(() => disabled())),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), rest())));
  const ownInput = sliderThumbInput(
    c,
    createMemo(() => latest(() => index())),
    createMemo(() => latest(() => disabled())),
    label,
    valueText,
  );
  const input = createMemo(() => latest(() => mergeProps(ownInput(), inputAria())));
  return (
    <div {...merged()}>
      {props.children}
      <input {...input()} />
    </div>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const SliderProvider = slider;
