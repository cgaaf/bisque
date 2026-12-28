// Generated from src/progress/progress.rx: change that.

import { action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest, watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId } from "../../src/internal/impl/props.ts";
import { rangeValue } from "../../src/internal/impl/range-format.ts";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type ProgressStatus = "indeterminate" | "progressing" | "complete";

export type ProgressContext = {
  // The value as given: null while the progress is indeterminate.
  value: number | null;
  // Clamped to [min, max]; null while indeterminate.
  clamped: number | null;
  // 0 to 100; null while indeterminate.
  percent: number | null;
  formatted: string;
  status: ProgressStatus;
  setLabelId: (id: string | undefined) => void;
};

export const progress = createContext<Accessor<ProgressContext>>();

export type ProgressRootProps = {
  // null (or a value that isn't finite) is indeterminate: work is happening, but how much is unknown.
  value: number | null;
  min?: number;
  max?: number;
  // How the value is shown and announced. Default: a percentage of the range.
  format?: Intl.NumberFormatOptions;
  locale?: string | string[];
  // The accessible text of the value, from the formatted value and the raw one.
  getAriaValueText?: (formattedValue: string, value: number | null) => string;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// The status attributes every part carries.
function progressState(c: Accessor<ProgressContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "data-indeterminate": c().status === "indeterminate" ? "" : undefined,
    "data-progressing": c().status === "progressing" ? "" : undefined,
    "data-complete": c().status === "complete" ? "" : undefined,
  }));
}

export function ProgressRoot(props: ProgressRootProps) {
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
  const status = createMemo<ProgressStatus>(() =>
    range().clamped === null ? "indeterminate" : range().clamped === high() ? "complete" : "progressing",
  );
  const self = createMemo(() => ({
    value: latest(() => props.value),
    clamped: range().clamped,
    percent: range().percent,
    formatted: range().formatted,
    status: status(),
    setLabelId: setLabelId,
  }));
  const getAriaValueText = createMemo(() => props.getAriaValueText);
  const valueText = createMemo(() =>
    getAriaValueText()
      ? getAriaValueText()!(
          range().formatted,
          latest(() => props.value),
        )
      : range().clamped === null
        ? "indeterminate progress"
        : range().formatted,
  );
  const state = progressState(self);
  const own = createMemo(() => ({
    role: "progressbar",
    "aria-valuemin": low(),
    "aria-valuemax": high(),
    "aria-valuenow": range().clamped ?? undefined,
    "aria-valuetext": valueText(),
    "aria-labelledby": labelId(),
    ...state(),
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, ["value", "min", "max", "format", "locale", "getAriaValueText"]),
    ),
  );
  return (
    <ProgressProvider value={self}>
      <div {...merged()}>{props.children}</div>
    </ProgressProvider>
  );
}

export function progressTrack(c: Accessor<ProgressContext>): Accessor<PartProps> {
  const state = progressState(c);
  return state;
}

export function ProgressTrack(props: DivProps) {
  const c = useContext(progress);
  const own = progressTrack(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// Its width is the share of the range done; it has none while indeterminate.
export function progressIndicator(c: Accessor<ProgressContext>): Accessor<PartProps> {
  const state = progressState(c);
  return createMemo<PartProps>(() => ({
    ...state(),
    style:
      c().percent === null
        ? undefined
        : { "inset-inline-start": "0", height: "inherit", width: `${c().percent}%` },
  }));
}

export function ProgressIndicator(props: DivProps) {
  const c = useContext(progress);
  const own = progressIndicator(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The formatted value, hidden from assistive technology (the root announces it). Empty while indeterminate.
// For other text, put `progressValue(c)` on an element of your own and show what you like from the context.
export function progressValue(c: Accessor<ProgressContext>): Accessor<PartProps> {
  const state = progressState(c);
  return createMemo<PartProps>(() => ({ ...state(), "aria-hidden": "true" }));
}

export function ProgressValue(props: Omit<SpanProps, "children">) {
  const c = useContext(progress);
  const own = progressValue(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <span {...merged()}>{c().formatted}</span>;
}

// Names the progress bar: the root's `aria-labelledby` points here.
export function progressLabel(c: Accessor<ProgressContext>, id: Accessor<string>): Accessor<PartProps> {
  const state = progressState(c);
  watch(
    () => [id()] as const,
    ([$0]) => {
      c().setLabelId($0);
      return () => {
        c().setLabelId(undefined);
      };
    },
  );
  return createMemo<PartProps>(() => ({ ...state(), id: id(), role: "presentation" }));
}

export function ProgressLabel(props: SpanProps) {
  const c = useContext(progress);
  const generated = createId("progress-label");
  const own = progressLabel(
    c,
    createMemo(() => latest(() => props.id) || generated),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["id"])));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const ProgressProvider = progress;
