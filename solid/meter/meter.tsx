// Generated from src/meter/meter.rx: change that.

import { action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest, watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId } from "../../src/internal/impl/props.ts";
import { rangeValue } from "../../src/internal/impl/range-format.ts";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type MeterContext = {
  value: number;
  // Clamped to [min, max].
  clamped: number;
  // 0 to 100.
  percent: number;
  formatted: string;
  setLabelId: (id: string | undefined) => void;
};

export const meter = createContext<Accessor<MeterContext>>();

export type MeterRootProps = {
  value: number;
  min?: number;
  max?: number;
  // How the value is shown and announced. Default: a percentage of the range.
  format?: Intl.NumberFormatOptions;
  locale?: string | string[];
  // The accessible text of the value, from the formatted value and the raw one.
  getAriaValueText?: (formattedValue: string, value: number) => string;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// A measurement within a known range (disk usage, battery level), not the progress of a task.
export function MeterRoot(props: MeterRootProps) {
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const low = createMemo(() => latest(() => props.min) ?? 0);
  const high = createMemo(() => latest(() => props.max) ?? 100);
  const range = createMemo(() =>
    rangeValue(
      latest(() => props.value),
      low(),
      high(),
      latest(() => props.locale),
      latest(() => props.format),
    ),
  );
  // A value that isn't a number reads as the minimum.
  const clamped = createMemo(() => range().clamped ?? low());
  const percent = createMemo(() => range().percent ?? 0);
  const getAriaValueText = createMemo(() => props.getAriaValueText);
  const own = createMemo(() => ({
    role: "meter",
    "aria-valuemin": low(),
    "aria-valuemax": high(),
    "aria-valuenow": clamped(),
    "aria-valuetext": getAriaValueText()
      ? getAriaValueText()!(
          range().formatted,
          latest(() => props.value),
        )
      : range().formatted,
    "aria-labelledby": labelId(),
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, ["value", "min", "max", "format", "locale", "getAriaValueText"]),
    ),
  );
  return (
    <MeterProvider
      value={createMemo(() => ({
        value: latest(() => props.value),
        clamped: clamped(),
        percent: percent(),
        formatted: range().formatted,
        setLabelId: setLabelId,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </MeterProvider>
  );
}

export function MeterTrack(props: DivProps) {
  return <div {...props} />;
}

// Its width is the value's share of the range.
export function meterIndicator(c: Accessor<MeterContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    style: { "inset-inline-start": "0", height: "inherit", width: `${c().percent}%` },
  }));
}

export function MeterIndicator(props: DivProps) {
  const c = useContext(meter);
  const own = meterIndicator(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The formatted value, hidden from assistive technology (the root announces it). For other text, put
// `meterValue()` on an element of your own and show what you like from the context.
export function meterValue(): PartProps {
  return { "aria-hidden": "true" };
}

export function MeterValue(props: Omit<SpanProps, "children">) {
  const c = useContext(meter);
  const merged = createMemo(() => latest(() => mergeProps(meterValue(), props)));
  return <span {...merged()}>{c().formatted}</span>;
}

// Names the meter: the root's `aria-labelledby` points here.
export function meterLabel(c: Accessor<MeterContext>, id: Accessor<string>): Accessor<PartProps> {
  watch(
    () => [id()] as const,
    ([$0]) => {
      c().setLabelId($0);
      return () => {
        c().setLabelId(undefined);
      };
    },
  );
  return createMemo<PartProps>(() => ({ id: id(), role: "presentation" }));
}

export function MeterLabel(props: SpanProps) {
  const c = useContext(meter);
  const generated = createId("meter-label");
  const own = meterLabel(
    c,
    createMemo(() => latest(() => props.id) || generated),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["id"])));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const MeterProvider = meter;
