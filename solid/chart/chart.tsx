// Generated from src/chart/chart.rx: change that.

// Charts for reports: lines, areas and columns over the same labels, drawn from plain data.
//
// The browser does the layout. Lines are an SVG stretched over the plot (`preserveAspectRatio="none"` with strokes that
// don't scale), and everything else is an element placed in percent, so nothing is measured and a resize costs no
// JavaScript. It is styled with CSS alone: each mark has its series' color in `--chart-color`.
//
// Reading a value is the native range input's work: ChartSlider is one over the labels, which gives the arrow keys, Home
// and End, and a screen reader hears the values of each label. A pointer over the plot reads the label under it.
// ChartTable says all of it as a table.
//
// Bars that lie flat, as for the answers to a question, need none of this: a list with a `width` in percent (the
// Reports recipe).
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  useContext,
  type Accessor,
} from "solid-js";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import {
  chartScale,
  chartPosition,
  chartMiddle,
  linePath,
  areaPath,
  chartBars,
  chartFormat,
  readChart,
  describeReading,
  indexAtPointer,
} from "../../src/internal/impl/chart.ts";
import {
  type ChartReading,
  type ChartScale,
  type ChartSeries,
  type DivProps,
  type InputProps,
  type PartProps,
  type TableProps,
} from "../types.tsx";

export type ChartContext = {
  labels: string[];
  // The places of the labels, from 0: a mark is drawn for each.
  places: number[];
  series: ChartSeries[];
  scale: ChartScale;
  stacked: boolean;
  // Writes a number as the axis and the readings do.
  format: (value: number) => string;
  // The label that is being read, by the pointer or the keyboard.
  active: number | undefined;
  // What the chart says there.
  reading: ChartReading | undefined;
  // Reads a label from the keyboard, or from controls of the app's own, until it is told otherwise.
  setActive: (index: number | undefined) => void;
  // Reads the one under the pointer for as long as it is there.
  setPointed: (index: number | undefined) => void;
  // The chart's own `aria-label` and `aria-labelledby`, which name its slider and table too.
  names: PartProps;
};

export const chart = createContext<Accessor<ChartContext>>();

export type ChartRootProps = {
  // What is along the bottom, such as months.
  labels: string[];
  // The values: `{ key, label, values, color }` each. `values` has one for each label, and `null` where there is none.
  series: ChartSeries[];
  // Where the axis starts, for values that are never near 0. It is moved for a value below it. Default: 0.
  min?: number;
  // Where the axis ends. It is moved for a value above it. Default: a round number.
  max?: number;
  // About how many steps the axis has. Default: 4.
  tickCount?: number;
  // The columns of a label are stacked, not side by side. Default: false.
  stacked?: boolean;
  // How numbers are written. Default: as the locale does.
  format?: Intl.NumberFormatOptions;
  locale?: string | string[];
} & DivProps;

// The chart's data and what is being read of it. Name it with `aria-label` or `aria-labelledby`. It runs from left to
// right in every language, as its lines do.
export function ChartRoot(props: ChartRootProps) {
  const setActive = action(function* (index: number | undefined): Generator<unknown, void, any> {
    setChosen(index);
    if (index !== undefined) {
      writePointed(undefined);
    }
  });
  const setPointed = action(function* (index: number | undefined): Generator<unknown, void, any> {
    writePointed(index);
  });
  const [chosen, setChosen] = createSignal<number | undefined>(undefined);
  const [pointed, writePointed] = createSignal<number | undefined>(undefined);
  const labels = createMemo(() => props.labels);
  const series = createMemo(() => props.series);
  const isStacked = createMemo(() => props.stacked ?? false);
  const scale = createMemo(() =>
    chartScale(series(), isStacked(), props.min, props.max, props.tickCount ?? 4),
  );
  const format = createMemo(() => chartFormat(props.locale, props.format));
  // Data can get shorter while its end is being read.
  const asked = createMemo(() => pointed() ?? chosen());
  const active = createMemo(() =>
    asked() === undefined || labels().length === 0
      ? undefined
      : asked()! < labels().length
        ? asked()
        : labels().length - 1,
  );
  const reading = createMemo(() => readChart(labels(), series(), active(), format()));
  const names = createMemo(() => ({
    "aria-label": props["aria-label"],
    "aria-labelledby": props["aria-labelledby"],
  }));
  const shared = createFields(
    createMemo(() => ({
      labels: labels(),
      places: labels().map((_, index) => index),
      series: series(),
      scale: scale(),
      stacked: isStacked(),
      format: format(),
      active: active(),
      reading: reading(),
      setActive: setActive,
      setPointed: setPointed,
      names: names(),
    })),
  );
  const merged = createMemo(() =>
    mergePropsExcept({ role: "group", dir: "ltr" }, props, [
      "labels",
      "series",
      "min",
      "max",
      "tickCount",
      "stacked",
      "format",
      "locale",
    ]),
  );
  return (
    <ChartProvider value={shared}>
      <div {...merged()}>{props.children}</div>
    </ChartProvider>
  );
}

// The box the marks are drawn in. Give it a height. A pointer in it reads the label it is over; on a touch screen, a
// finger that moves sideways does.
export function ChartPlot(props: DivProps) {
  const read = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (c().labels.length > 0) {
      c().setPointed(indexAtPointer(event, c().labels.length));
    }
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    c().setPointed(undefined);
  });
  const c = useContext(chart);
  const own = createMemo(() => ({
    "data-reading": c().active === undefined ? undefined : "",
    style: { position: "relative", "touch-action": "pan-y" },
    onPointerMove: read,
    onPointerDown: read,
    onPointerLeave: leave,
  }));
  const merged = createMemo(() => mergeProps(own(), props));
  return <div {...merged()}>{props.children}</div>;
}

// A line across the plot for each step of the axis.
export function ChartGrid(props: DivProps) {
  const c = useContext(chart);
  return (
    <For each={c().scale.ticks}>
      {(tick) => {
        const own = createMemo(() => ({
          "aria-hidden": "true",
          "data-zero": tick === 0 ? "" : undefined,
          style: { position: "absolute", "inset-inline": "0", bottom: `${chartPosition(c().scale, tick)}%` },
        }));
        const merged = createMemo(() => mergeProps(own(), props));
        return <div {...merged()} />;
      }}
    </For>
  );
}

// The numbers of the axis, each a `<span>` whose bottom is at its step: move it down by half its height with
// `translate`. Put it in the ChartPlot, beside it with a negative inset, or in a column of the same height.
export function ChartYAxis(props: Omit<DivProps, "children">) {
  const c = useContext(chart);
  const merged = createMemo(() => mergeProps({ "aria-hidden": "true" }, props));
  return (
    <div {...merged()}>
      <For each={c().scale.ticks}>
        {(tick) => (
          <span style={{ position: "absolute", bottom: `${chartPosition(c().scale, tick)}%` }}>
            {c().format(tick)}
          </span>
        )}
      </For>
    </div>
  );
}

export type ChartXAxisProps = {
  // Show every so many labels, where they don't all fit. The last is always one of them. Default: 1.
  every?: number;
} & Omit<DivProps, "children">;

// The labels along the bottom, each a `<span>` as wide as its share of the plot. Text may stick out of it.
export function ChartXAxis(props: ChartXAxisProps) {
  const c = useContext(chart);
  const every = createMemo(() => props.every ?? 1);
  const merged = createMemo(() =>
    mergePropsExcept(
      {
        "aria-hidden": "true",
        style: { display: "grid", "grid-template-columns": `repeat(${c().labels.length}, minmax(0, 1fr))` },
      },
      props,
      ["every"],
    ),
  );
  return (
    <div {...merged()}>
      <For each={c().places}>
        {(index) => (
          <span data-active={c().active === index ? "" : undefined}>
            {(c().labels.length - 1 - index) % every() === 0 ? c().labels[index] : ""}
          </span>
        )}
      </For>
    </div>
  );
}

export type ChartMarkProps = {
  // The key of the series it draws.
  series: string;
} & Omit<PartProps, "series">;

function colorOf(series: ChartSeries | undefined): PartProps {
  return series?.color === undefined ? {} : { "--chart-color": series.color };
}

// A series as a line. Style its `stroke`. A missing value is a gap.
export function ChartLine(props: ChartMarkProps) {
  const c = useContext(chart);
  const mine = createMemo(() => c().series.find((each) => each.key === props.series));
  const own = createMemo(() => ({
    "aria-hidden": "true",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "data-series": props.series,
    style: {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      overflow: "visible",
      ...colorOf(mine()),
    },
  }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["series"]));
  return (
    <svg {...merged()}>
      <path
        d={linePath(mine()?.values ?? [], c().labels.length, c().scale)}
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  );
}

// The area between a series and 0. Style its `fill`, and put it before the ChartLine.
export function ChartArea(props: ChartMarkProps) {
  const c = useContext(chart);
  const mine = createMemo(() => c().series.find((each) => each.key === props.series));
  const own = createMemo(() => ({
    "aria-hidden": "true",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "data-series": props.series,
    style: { position: "absolute", inset: "0", width: "100%", height: "100%", ...colorOf(mine()) },
  }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["series"]));
  return (
    <svg {...merged()}>
      <path d={areaPath(mine()?.values ?? [], c().labels.length, c().scale)} stroke="none" />
    </svg>
  );
}

// A dot on a series' line at the label that is being read, or at the last value while none is. It is centred on the point.
export function ChartDot(props: ChartMarkProps) {
  const c = useContext(chart);
  const mine = createMemo(() => c().series.find((each) => each.key === props.series));
  const values = createMemo(() => mine()?.values ?? []);
  const index = createMemo(() => c().active ?? values().findLastIndex((each) => each !== null));
  const value = createMemo(() => values()[index()]);
  const own = createMemo(() => ({
    "aria-hidden": "true",
    "data-series": props.series,
    style: {
      position: "absolute",
      translate: "-50% 50%",
      left: `${chartMiddle(index(), c().labels.length)}%`,
      bottom: value() === null ? "0" : `${chartPosition(c().scale, value()!)}%`,
      ...colorOf(mine()),
    },
  }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["series"]));
  return (
    <Show when={value() !== null}>
      <div {...merged()} />
    </Show>
  );
}

export type ChartColumnsProps = {
  // The keys of the series it draws. Default: all of them.
  series?: string[];
} & Omit<DivProps, "children">;

// A column for each label, with a `<span>` for each series: side by side, or on top of each other with `stacked`. The
// element is a grid with a column for each bar: pad it with a length for the room between two labels, `column-gap` parts the
// bars, and `grid-auto-columns` limits their width.
export function ChartColumns(props: ChartColumnsProps) {
  const c = useContext(chart);
  const drawn = createMemo(() =>
    props.series === undefined ? c().series : c().series.filter((each) => props.series?.includes(each.key)),
  );
  return (
    <For each={c().places}>
      {(index) => {
        const bars = createMemo(() => chartBars(drawn(), index, c().stacked, c().scale));
        const own = createMemo(() => ({
          "aria-hidden": "true",
          style: {
            position: "absolute",
            "inset-block": "0",
            left: `${(index * 100) / c().labels.length}%`,
            width: `${100 / c().labels.length}%`,
            "box-sizing": "border-box",
            display: "grid",
            "grid-auto-flow": "column",
          },
        }));
        const merged = createMemo(() => mergePropsExcept(own(), props, ["series"]));
        return (
          <div {...merged()}>
            <For each={bars()}>
              {(bar) => (
                <span
                  data-series={bar.key}
                  data-negative={bar.negative ? "" : undefined}
                  data-outer={bar.outer ? "" : undefined}
                  style={{
                    position: "relative",
                    "grid-row": "1",
                    "grid-column": c().stacked ? "1" : undefined,
                    "align-self": "end",
                    height: `${bar.height}%`,
                    bottom: `${bar.bottom}%`,
                    "--chart-color": bar.color,
                  }}
                />
              )}
            </For>
          </div>
        );
      }}
    </For>
  );
}

// Marks the label that is being read: an element as wide as the label's share of the plot and as tall as the plot. Draw a
// hairline in the middle of it for lines, or fill it behind columns.
export function ChartCursor(props: DivProps) {
  const c = useContext(chart);
  const own = createMemo(() => ({
    "aria-hidden": "true",
    style: {
      position: "absolute",
      "inset-block": "0",
      width: `${100 / c().labels.length}%`,
      left: `${((c().active ?? 0) * 100) / c().labels.length}%`,
    },
  }));
  const merged = createMemo(() => mergeProps(own(), props));
  return (
    <Show when={c().reading !== undefined}>
      <div {...merged()}>{props.children}</div>
    </Show>
  );
}

// Beside the label that is being read, on the side with more room. Its children say what the values are there: take them
// from the context's `reading`.
export function ChartTooltip(props: DivProps) {
  const c = useContext(chart);
  const after = createMemo(() => ((c().active ?? 0) + 0.5) * 2 <= c().labels.length);
  const middle = createMemo(() => chartMiddle(c().active ?? 0, c().labels.length));
  const own = createMemo(() => ({
    "aria-hidden": "true",
    "data-side": after() ? "right" : "left",
    style: {
      position: "absolute",
      top: "0",
      left: after() ? `${middle()}%` : undefined,
      right: after() ? undefined : `${100 - middle()}%`,
      "pointer-events": "none",
    },
  }));
  const merged = createMemo(() => mergeProps(own(), props));
  return (
    <Show when={c().reading !== undefined}>
      <div {...merged()}>{props.children}</div>
    </Show>
  );
}

export type ChartSliderProps = {
  // What a screen reader hears for a missing value. Default: "no value".
  noValueText?: string;
} & Omit<InputProps, "type" | "min" | "max" | "step" | "value" | "children">;

// Reads the chart from the keyboard: a native range input over the labels, transparent over the whole plot. Its arrow keys go
// from label to label, and a screen reader hears each one's values. It starts at the last label. Draw the focus ring
// on the ChartPlot, with `:has(:focus-visible)`.
export function ChartSlider(props: ChartSliderProps) {
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().setActive(event.currentTarget.valueAsNumber);
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    c().setActive(at());
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    c().setActive(undefined);
  });
  const c = useContext(chart);
  const last = createMemo(() => c().labels.length - 1);
  const at = createMemo(() => c().active ?? last());
  const spoken = createMemo(() =>
    describeReading(readChart(c().labels, c().series, at(), c().format), props.noValueText ?? "no value"),
  );
  const own = createMemo(() => ({
    ...c().names,
    type: "range",
    min: 0,
    max: last(),
    step: 1,
    value: at(),
    "aria-valuetext": spoken(),
    style: {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      margin: "0",
      opacity: "0",
      "pointer-events": "none",
    },
    onInput: input,
    onFocus: focus,
    onBlur: blur,
  }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["noValueText"]));
  return (
    <Show when={last() >= 0}>
      <input {...merged()} />
    </Show>
  );
}

// The same numbers as a table: a row for each label and a column for each series. Show it, put it in a `<details>`, or
// hide it from view and leave it to screen readers.
export function ChartTable(props: Omit<TableProps, "children">) {
  const c = useContext(chart);
  const merged = createMemo(() => mergeProps(c().names, props));
  return (
    <table {...merged()}>
      <thead>
        <tr>
          <td />
          <For each={c().series}>{(each) => <th scope="col">{each.label}</th>}</For>
        </tr>
      </thead>
      <tbody>
        <For each={c().places}>
          {(index) => (
            <tr>
              <th scope="row">{c().labels[index]}</th>
              <For each={c().series}>
                {(each) => <td>{each.values[index] === null ? "–" : c().format(each.values[index] ?? 0)}</td>}
              </For>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const ChartProvider = chart;
