// Generated from src/color-picker/color-picker.rx: change that.

// Choosing a color: an area for two channels at once, a slider per channel, a text that reads any CSS color, and
// presets. The value is a CSS color.
//
// The sliders, the numbers and the presets are native inputs with `form=""`, which belong to no form: the form they are
// in neither validates nor submits them. A hidden input holds the value for it.
import {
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
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  withoutHandlers,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFormReset } from "../../src/internal/impl/field.ts";
import { createCheckedInput } from "../../src/internal/impl/checked-input.ts";
import { createShownValue, showValue } from "../../src/internal/impl/shown-value.ts";
import { focusElement } from "../internal/dom.ts";
import { field, fieldGroupProps } from "../field/context.tsx";
import {
  defaultChannel,
  channelRange,
  channelValue,
  channelText,
  channelName,
  withChannel,
  isInGamut,
  intoGamut,
  sameColor,
  valueOf,
  readColor,
  readColorOrBlack,
  channelGradient,
  areaGradient,
  startDrag,
  createRelease,
  dragPoint,
  areaKey,
  createAreaPaint,
  canPickFromScreen,
  pickFromScreen,
} from "../../src/internal/impl/color-picker.ts";
import type {
  Color,
  ColorSpace,
  ColorChannel,
  ColorFormat,
  ColorGamut,
} from "../../src/internal/color-picker.d.ts";
import {
  type ButtonProps,
  type CanvasProps,
  type DivProps,
  type InputProps,
  type PartProps,
  type SpanProps,
} from "../types.tsx";

export type ColorPickerContext = {
  // The value: a CSS color.
  value: string;
  // What the parts show. While a drag is on, it may be outside the gamut.
  color: Color;
  space: ColorSpace;
  gamut: ColorGamut;
  disabled: boolean;
  readOnly: boolean;
  // Counts changes, those that weren't taken too: the inputs show the color again after each.
  revision: number;
  // The name that makes the presets one group.
  groupName: string;
  getChannelLabel: (channel: ColorChannel) => string;
  // `done` ends the changes since the last one that did: a drag is many of them.
  change: (next: Color, done: boolean) => void;
};

export const colorPicker = createContext<Accessor<ColorPickerContext>>();

export type ColorPickerRootProps = {
  // The color, as any CSS color.
  value?: string;
  defaultValue?: string;
  // Every change, while dragging too.
  onValueChange?: (value: string) => void;
  // When a change is final: once a drag ends, and on each key press, preset or typed color.
  onValueCommitted?: (value: string) => void;
  // The space whose channels the parts edit. Default: "hsv".
  space?: ColorSpace;
  // How the value is written. Default: hex for hsv, else the space's own way.
  format?: ColorFormat;
  // The colors the value can be. Default: "srgb".
  gamut?: ColorGamut;
  disabled?: boolean;
  // The parts can be focused, but nothing changes.
  readOnly?: boolean;
  // With a name (or inside a named FieldRoot), the value is submitted with the form.
  name?: string;
  form?: string;
  // Names a channel's slider and number for screen readers. Default: "Hue", "Saturation"…
  getChannelLabel?: (channel: ColorChannel) => string;
} & DivProps;

export function ColorPickerRoot(props: ColorPickerRootProps) {
  // The owner's handlers run in a change of their own, and `changing` ends in one after that, as in Slider.
  const settle = action(function* (): Generator<unknown, void, any> {
    setChanging(false);
  });
  const change = action(function* (next: Color, done: boolean): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    if (isLocked()) {
      if (done) {
        setChanging(false);
      }
      return;
    }
    const to = done ? intoGamut(next, gamut()) : next;
    const written = valueOf(to, props.format, gamut());
    const isNew = written !== value();
    const isChange = isNew || changing();
    setMade({ color: to, value: isChange ? written : current() });
    setChanging(isChange);
    if (isNew) {
      setUncontrolled(written);
      if (props.onValueChange) {
        const report = props.onValueChange;
        onFlush(() => {
          report(written);
        });
      }
    }
    if (done && isChange) {
      const report = props.onValueCommitted;
      onFlush(() => {
        if (report) {
          report(written);
        }
        onFlush(() => {
          settle();
        });
      });
    }
  });
  const reset = action(function* (): Generator<unknown, void, any> {
    const next = givenValue() ?? initialValue();
    if (givenValue() === undefined && next !== uncontrolled()) {
      setUncontrolled(next);
      if (props.onValueChange) {
        const report = props.onValueChange;
        onFlush(() => {
          report(next);
        });
      }
    }
    if (f()) {
      f()!.reset(next);
    }
  });
  const writeHidden = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setHiddenSignal(element);
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<string>(
    untrack(() => props.defaultValue ?? "#000000"),
  );
  // The color as it was made here, and the owner's value that it stands for: gray keeps its hue in it, and it may be
  // outside the gamut during a drag.
  const [made, setMade] = createSignal<{ color: Color; value: string } | undefined>(undefined);
  // Between a change and its commit the parts show `made`, whatever the owner's value is, as Slider does.
  const [changing, setChanging] = createSignal(false);
  const [revision, setRevision] = createSignal(0);
  const [hidden, setHiddenSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const groupName = createId("color-picker");
  // Often read from an answer that can fail: that is the app's to show, not the picker's.
  const safe: ColorPickerRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const current = createMemo(() => givenValue() ?? uncontrolled());
  const initialValue = createMemo(() => untrack(() => current()));
  const space = createMemo(() => props.space ?? "hsv");
  const gamut = createMemo(() => props.gamut ?? "srgb");
  const isDisabled = createMemo(() => (safe.disabled ?? false) || (f()?.disabled ?? false));
  const isReadOnly = createMemo(() => props.readOnly ?? false);
  const isLocked = createMemo(() => isDisabled() || isReadOnly());
  const known = createMemo(() =>
    made() !== undefined &&
    made()!.color.space === space() &&
    ((changing() && !isLocked()) || made()!.value === current())
      ? made()!.color
      : undefined,
  );
  const color = createMemo(() => known() ?? readColorOrBlack(current(), space(), gamut(), made()?.color));
  const value = createMemo(() => valueOf(color(), props.format, gamut()));
  createFormReset(hidden, reset);
  const setHidden = createRef(writeHidden);
  const getChannelLabel = createMemo(() => props.getChannelLabel ?? channelName);
  const inField = fieldGroupProps(f);
  const own = createMemo(() =>
    mergeProps(inField(), {
      role: "group",
      "aria-disabled": isDisabled() ? "true" : undefined,
      "data-disabled": isDisabled() ? "" : undefined,
      "data-readonly": isReadOnly() ? "" : undefined,
      "data-out-of-gamut": isInGamut(color(), gamut()) ? undefined : "",
      style: { "--color-picker-color": value() },
    }),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "onValueCommitted",
        "space",
        "format",
        "gamut",
        "disabled",
        "readOnly",
        "name",
        "form",
        "getChannelLabel",
      ]),
    ),
  );
  watch(
    () => [value()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <ColorPickerProvider
      value={createMemo(() => ({
        value: value(),
        color: color(),
        space: space(),
        gamut: gamut(),
        disabled: isDisabled(),
        readOnly: isReadOnly(),
        revision: revision(),
        groupName: groupName,
        getChannelLabel: getChannelLabel(),
        change: change,
      }))}
    >
      <div {...merged()}>
        <input
          type="hidden"
          ref={setHidden}
          name={props.name ?? f()?.name}
          form={props.form}
          value={value()}
          disabled={isDisabled()}
        />
        {props.children}
      </div>
    </ColorPickerProvider>
  );
}

export type ColorPickerAreaContext = { x: ColorChannel; y: ColorChannel };

export const colorPickerArea = createContext<Accessor<ColorPickerAreaContext>>();

export type ColorPickerAreaProps = {
  // The channel across, left to right. Default: saturation, red in srgb and chroma in oklch.
  x?: ColorChannel;
  // The channel up, bottom to top. Default: brightness or lightness, green in srgb.
  y?: ColorChannel;
} & DivProps;

// Edits two channels: a press moves the color there and starts a drag. The thumb is placed within it.
export function ColorPickerArea(props: ColorPickerAreaProps) {
  const move = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    const point = dragPoint(event, event.currentTarget);
    if (point) {
      c().change(
        withChannel(
          withChannel(c().color, x(), point.x * channelRange(x()).max),
          y(),
          point.y * channelRange(y()).max,
        ),
        false,
      );
    }
  });
  const press = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!event.defaultPrevented && startDrag(event, event.currentTarget)) {
      move(event);
    }
  });
  const end = action(function* (): Generator<unknown, void, any> {
    c().change(c().color, true);
  });
  const c = useContext(colorPicker);
  const x = createMemo(() => latest(() => props.x) ?? defaultChannel(c().space, "x"));
  const y = createMemo(() => latest(() => props.y) ?? defaultChannel(c().space, "y"));
  const background = createMemo(() => areaGradient(c().color, x(), y()));
  const own = createMemo(() => ({
    style: { position: "relative", "touch-action": "none", "--color-area-background": background() },
    onPointerDown: press,
    onPointerMove: move,
    onLostPointerCapture: end,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["x", "y"])));
  return (
    <ColorPickerAreaProvider value={createMemo(() => ({ x: x(), y: y() }))}>
      <div {...merged()}>{props.children}</div>
    </ColorPickerAreaProvider>
  );
}

// Paints the area, for the channels no gradient draws, such as oklch's. Colors outside the gamut stay clear. `width` and
// `height` are how many points it paints; its size is CSS's.
export function ColorPickerAreaCanvas(props: CanvasProps) {
  const write = action(function* (next: HTMLCanvasElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const c = useContext(colorPicker);
  const area = useContext(colorPickerArea);
  const [element, writeElement] = createSignal<HTMLCanvasElement | undefined>(undefined);
  const setElement = createRef(write);
  createAreaPaint(
    element,
    createMemo(() => c().color),
    createMemo(() => area().x),
    createMemo(() => area().y),
    createMemo(() => c().gamut),
  );
  const merged = createMemo(() =>
    latest(() => mergeProps({ "aria-hidden": "true", width: 128, height: 128, ref: setElement }, props)),
  );
  return <canvas {...merged()} />;
}

// What the native inputs of a channel share.
function channelInput(c: Accessor<ColorPickerContext>, channel: Accessor<ColorChannel>): Accessor<PartProps> {
  const range = createMemo(() => channelRange(channel()));
  const isDisabled = createMemo(() => c().disabled);
  const isReadOnly = createMemo(() => c().readOnly);
  const label = createMemo(() => c().getChannelLabel(channel()));
  return createMemo<PartProps>(() => ({
    form: "",
    min: 0,
    max: range().max,
    step: range().step,
    disabled: isDisabled() ? true : undefined,
    "aria-label": label(),
    "data-channel": channel(),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-readonly": isReadOnly() ? "" : undefined,
  }));
}

// Where the color is in the area. Inside it are two native range inputs, one per channel, which screen readers can
// move; the arrow keys move both, and only the one used last is a Tab stop.
export function ColorPickerAreaThumb(props: DivProps) {
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.defaultPrevented) {
      return;
    }
    const move = areaKey(event, x(), y());
    if (move === undefined) {
      return;
    }
    event.preventDefault();
    setVertical(move.channel === y());
    setMoved(moved() + 1);
    c().change(withChannel(c().color, move.channel, channelValue(c().color, move.channel) + move.by), true);
  });
  const c = useContext(colorPicker);
  const area = useContext(colorPickerArea);
  const [vertical, setVertical] = createSignal(false);
  // Counts key presses: after one, focus is on the input of the channel that moved, which screen readers then read.
  const [moved, setMoved] = createSignal(0);
  const x = createMemo(() => area().x);
  const y = createMemo(() => area().y);
  const left = createMemo(() => (channelValue(c().color, x()) / channelRange(x()).max) * 100);
  const bottom = createMemo(() => (channelValue(c().color, y()) / channelRange(y()).max) * 100);
  const own = createMemo(() => ({
    "data-disabled": c().disabled ? "" : undefined,
    style: { position: "absolute", left: `${left()}%`, bottom: `${bottom()}%`, translate: "-50% 50%" },
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <div {...merged()}>
      {props.children}
      <AreaInput channel={x()} current={!vertical()} moved={moved()} />
      <AreaInput channel={y()} current={vertical()} moved={moved()} />
    </div>
  );
}

// One of the area's range inputs, out of sight in the thumb.
function AreaInput(props: { channel: ColorChannel; current: boolean; moved: number }) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().change(withChannel(c().color, channel(), event.currentTarget.valueAsNumber), true);
  });
  const channel = createMemo(() => props.channel);
  const current = createMemo(() => props.current);
  const moved = createMemo(() => props.moved);
  const c = useContext(colorPicker);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  createShownValue(
    element,
    createMemo(() => channelText(c().color, channel())),
    createMemo(() => c().revision),
  );
  const shared = channelInput(c, channel);
  const input = createMemo<PartProps>(() => ({
    ...shared(),
    type: "range",
    tabIndex: current() ? 0 : -1,
    "aria-valuetext": `${channelText(c().color, channel())}${channelRange(channel()).unit}`,
    style: {
      position: "absolute",
      width: "100%",
      height: "100%",
      margin: "0",
      opacity: "0",
      "pointer-events": "none",
    },
    onChange: change,
    ref: setElement,
  }));
  watch(
    () => [moved()] as const,
    () => {
      if (moved() > 0 && current()) {
        focusElement(element());
      }
    },
  );
  return <input {...input()} />;
}

export type ColorPickerSliderProps = {
  // Which channel it edits. Default: the one that the area doesn't.
  channel?: ColorChannel;
  // Vertical, the most is at the top. Default: "horizontal".
  orientation?: "horizontal" | "vertical";
} & Omit<InputProps, "value" | "min" | "max" | "step">;

// Edits one channel: a native range input. Style its thumb with `::-webkit-slider-thumb` and `::-moz-range-thumb`.
export function ColorPickerSlider(props: ColorPickerSliderProps) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const drag = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().change(withChannel(c().color, channel(), event.currentTarget.valueAsNumber), false);
  });
  const end = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().change(withChannel(c().color, channel(), event.currentTarget.valueAsNumber), true);
  });
  // A drag that comes back to where it started ends without a change event.
  const release = action(function* (): Generator<unknown, void, any> {
    c().change(c().color, true);
  });
  const c = useContext(colorPicker);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  const channel = createMemo(() => latest(() => props.channel) ?? defaultChannel(c().space, "slider"));
  const isVertical = createMemo(() => (latest(() => props.orientation) ?? "horizontal") === "vertical");
  const text = createMemo(() => channelText(c().color, channel()));
  createShownValue(
    element,
    text,
    createMemo(() => c().revision),
  );
  createRelease(element, release);
  const shared = channelInput(c, channel);
  const own = createMemo(() => ({
    ...shared(),
    type: "range",
    "aria-valuetext": `${text()}${channelRange(channel()).unit}`,
    "data-orientation": isVertical() ? "vertical" : "horizontal",
    style: {
      direction: isVertical() ? "rtl" : "ltr",
      "writing-mode": isVertical() ? "vertical-lr" : undefined,
      "--color-slider-background": channelGradient(
        c().color,
        channel(),
        c().gamut,
        isVertical() ? "to top" : "to right",
      ),
    },
    onInput: drag,
    onChange: end,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["channel", "orientation"])));
  return <input {...merged()} />;
}

export type ColorPickerChannelInputProps = {
  // Which channel it edits.
  channel: ColorChannel;
} & Omit<InputProps, "value" | "min" | "max" | "step">;

// Edits one channel as a number: a native number input, which sets the color on Enter, when it is left and with its
// arrows.
export function ColorPickerChannelInput(props: ColorPickerChannelInputProps) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().change(withChannel(c().color, channel(), event.currentTarget.valueAsNumber), true);
  });
  const c = useContext(colorPicker);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  const channel = createMemo(() => latest(() => props.channel));
  createShownValue(
    element,
    createMemo(() => channelText(c().color, channel())),
    createMemo(() => c().revision),
  );
  const shared = channelInput(c, channel);
  const own = createMemo(() => ({
    ...shared(),
    type: "number",
    readOnly: c().readOnly ? true : undefined,
    onChange: change,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["channel"])));
  return <input {...merged()} />;
}

// The value as text. It reads any CSS color on Enter or when it is left; text that isn't one goes back to the value, and
// so does all of it on Escape.
export function ColorPickerInput(props: Omit<InputProps, "value">) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().change(readColor(event.currentTarget.value, c().space, c().gamut, c().color) ?? c().color, true);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.key === "Escape" && element() && element()!.value !== value()) {
      // It is the text that Escape is for, not the popup the picker is in.
      event.preventDefault();
      showValue(element(), value());
    }
  });
  const c = useContext(colorPicker);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  const value = createMemo(() => c().value);
  createShownValue(
    element,
    value,
    createMemo(() => c().revision),
  );
  const own = createMemo(() => ({
    type: "text",
    form: "",
    autocomplete: "off",
    spellcheck: false,
    disabled: c().disabled ? true : undefined,
    readOnly: c().readOnly ? true : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    "data-readonly": c().readOnly ? "" : undefined,
    onChange: change,
    onKeyDown: keyDown,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

// Shows the color, and is read as the value. Name it with `aria-label` where that says too little.
export function ColorPickerSwatch(props: SpanProps) {
  const c = useContext(colorPicker);
  const merged = createMemo(() => latest(() => mergeProps({ role: "img", "aria-label": c().value }, props)));
  return <span {...merged()}>{props.children}</span>;
}

// The preset colors, as one radio group.
export function ColorPickerSwatches(props: DivProps) {
  const merged = createMemo(() => latest(() => mergeProps({ role: "radiogroup" }, props)));
  return <div {...merged()}>{props.children}</div>;
}

export type ColorPickerSwatchItemProps = {
  // The color it picks, as any CSS color.
  value: string;
} & Omit<InputProps, "value">;

// One preset: a native radio, checked while the picker has its color, however that is written. Name it with
// `aria-label`; its name is the value until then.
export function ColorPickerSwatchItem(props: ColorPickerSwatchItemProps) {
  const write = action(function* (next: HTMLInputElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  // Gray keeps the hue that was there.
  const pick = action(function* (): Generator<unknown, void, any> {
    c().change(readColorOrBlack(value(), c().space, c().gamut, c().color), true);
  });
  const c = useContext(colorPicker);
  const [element, writeElement] = createSignal<HTMLInputElement | undefined>(undefined);
  const setElement = createRef(write);
  const value = createMemo(() => latest(() => props.value));
  const color = createMemo(() => readColorOrBlack(value(), c().space, c().gamut, undefined));
  const isChecked = createMemo(() => sameColor(color(), c().color));
  createCheckedInput(
    element,
    isChecked,
    () => false,
    createMemo(() => c().revision),
  );
  const own = createMemo(() => ({
    type: "radio",
    form: "",
    name: c().groupName,
    value: value(),
    disabled: c().disabled ? true : undefined,
    "aria-label": value(),
    "data-readonly": c().readOnly ? "" : undefined,
    style: { "--color-picker-color": value() },
    onChange: pick,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

// Picks a color from anywhere on the screen. Only Chrome and Edge on a computer can: elsewhere it is hidden.
export function ColorPickerEyeDropper(props: ButtonProps) {
  const pick = action(function* (text: string): Generator<unknown, void, any> {
    const color = readColor(text, c().space, c().gamut, c().color);
    if (color) {
      c().change(color, true);
    }
  });
  const press = action(function* (): Generator<unknown, void, any> {
    pickFromScreen(pick);
  });
  const c = useContext(colorPicker);
  const isDisabled = createMemo(() => c().disabled || c().readOnly);
  const own = createMemo(() => ({
    type: "button",
    hidden: canPickFromScreen() ? undefined : true,
    disabled: isDisabled() ? true : undefined,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), withoutHandlers(props, isDisabled()))));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const ColorPickerProvider = colorPicker;
const ColorPickerAreaProvider = colorPickerArea;
