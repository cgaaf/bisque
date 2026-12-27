// The numbers behind a chart: its axis, where each value sits on it, and the shapes of its lines. Everything is in percent
// of the plot, from its bottom left, so nothing is measured and nothing runs when the page is resized. `../chart.d.rx`
// declares how `.rx` may call it.

export type ChartSeries = {
  key: string;
  label: string;
  /** One for each of the chart's labels. `null` is a gap. */
  values: (number | null)[];
  /** Its `--chart-color`: any CSS color. */
  color?: string | undefined;
};
export type ChartScale = { low: number; high: number; ticks: number[] };
export type ChartReading = {
  label: string;
  items: { key: string; label: string; color: string | undefined; value: number | null; text: string }[];
};

const isNumber = (value: number | null | undefined): value is number => Number.isFinite(value);

/** What the plot has to hold: every value, or with `stacked` the top and bottom of every stack. Infinite when there is none. */
function extent(series: readonly ChartSeries[], stacked: boolean): [low: number, high: number] {
  let low = Infinity;
  let high = -Infinity;
  const take = (value: number) => {
    low = Math.min(low, value);
    high = Math.max(high, value);
  };
  if (stacked) {
    const length = Math.max(0, ...series.map(({ values }) => values.length));
    for (let at = 0; at < length; at += 1) {
      const values = series.map((each) => each.values[at]).filter(isNumber);
      take(values.reduce((sum, value) => sum + Math.max(value, 0), 0));
      take(values.reduce((sum, value) => sum + Math.min(value, 0), 0));
    }
  } else for (const { values } of series) for (const value of values) if (isNumber(value)) take(value);
  return [low, high];
}

/** The nearest of 1, 2 and 5 times a power of ten that is no smaller. */
function roundStep(step: number): number {
  const power = 10 ** Math.floor(Math.log10(step));
  const lead = step / power;
  return (lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 5 ? 5 : 10) * power;
}

/** Without the error of 3 * 0.1, which is 0.30000000000000004: to as many decimals as the step has. */
function clean(value: number, step: number): number {
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  return decimals > 100 ? value : Number(value.toFixed(decimals));
}

/**
 * The axis: about `count` round steps that hold every value. It starts at 0 unless `min` says otherwise. `min` and `max`
 * are its ends as long as the values are between them.
 */
export function chartScale(
  series: readonly ChartSeries[],
  stacked: boolean,
  min: number | undefined,
  max: number | undefined,
  count: number,
): ChartScale {
  const [lowest, highest] = extent(series, stacked);
  const from = Math.min(lowest, min ?? 0);
  let to = Math.max(highest, max ?? (min === undefined ? 0 : from));
  if (to <= from) to = from + 1;
  // The smallest numbers there are have no power of ten below them.
  const step = roundStep(Math.max((to - from) / Math.max(1, count), 1e-300));
  const first = Math.floor(from / step);
  const last = Math.ceil(to / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, at) => clean((first + at) * step, step));
  const low = from === min ? min : Math.min(ticks[0], from);
  const high = to === max ? max : Math.max(ticks[ticks.length - 1], to);
  return { low, high, ticks: ticks.filter((tick) => tick >= low && tick <= high) };
}

/** Where a value is, in percent from the bottom. */
export const chartPosition = ({ low, high }: ChartScale, value: number): number =>
  ((value - low) / (high - low)) * 100;

/** Where the middle of a label's band is, in percent from the left. */
export const chartMiddle = (index: number, length: number): number => ((index + 0.5) / length) * 100;

const round = (value: number) => Math.round(value * 1000) / 1000;

/** The runs of values with no gap in them, as points of a 100 by 100 box whose top is 0. */
function runs(
  values: readonly (number | null)[],
  length: number,
  scale: ChartScale,
): [x: number, y: number][][] {
  const all: [number, number][][] = [[]];
  values.slice(0, length).forEach((value, index) => {
    if (isNumber(value))
      all[all.length - 1].push([round(chartMiddle(index, length)), round(100 - chartPosition(scale, value))]);
    else if (all[all.length - 1].length > 0) all.push([]);
  });
  return all.filter((points) => points.length > 0);
}

// A value alone between two gaps is a line to itself: with a round cap it shows as a dot.
const through = (points: [number, number][]) =>
  points.map(([x, y], at) => `${at === 0 ? "M" : "L"}${x} ${y}`).join("") +
  (points.length === 1 ? `L${points[0][0]} ${points[0][1]}` : "");

/** The `d` of a series' line, broken where a value is missing. */
export const linePath = (values: readonly (number | null)[], length: number, scale: ChartScale): string =>
  runs(values, length, scale).map(through).join("");

/** The `d` of the area between the line and 0, or the end of the axis nearest to it. */
export function areaPath(values: readonly (number | null)[], length: number, scale: ChartScale): string {
  const base = round(100 - chartPosition(scale, Math.min(Math.max(0, scale.low), scale.high)));
  return runs(values, length, scale)
    .map((points) => `${through(points)}L${points[points.length - 1][0]} ${base}L${points[0][0]} ${base}Z`)
    .join("");
}

export type ChartBar = {
  key: string;
  color: string | undefined;
  /** Percent from the bottom, and tall. */
  bottom: number;
  height: number;
  negative: boolean;
  /** The one whose end is the column's: the last of a stack, on its side of 0. Every bar that isn't stacked is. */
  outer: boolean;
};

/** The bars of one label's column, side by side or stacked away from 0. */
export function chartBars(
  series: readonly ChartSeries[],
  index: number,
  stacked: boolean,
  scale: ChartScale,
): ChartBar[] {
  const base = Math.min(Math.max(0, scale.low), scale.high);
  let above = base;
  let below = base;
  const bars = series.flatMap(({ key, color, values }) => {
    const given = values[index];
    // Side by side, a missing value keeps its place, with nothing in it.
    if (!isNumber(given) && stacked) return [];
    const value = isNumber(given) ? given : base;
    const negative = value < 0;
    const start = stacked ? (negative ? below : above) : base;
    const end = stacked ? start + value : value;
    if (negative) below = end;
    else above = end;
    const [from, to] = [start, end].map((each) => chartPosition(scale, each));
    return [
      { key, color, bottom: Math.min(from, to), height: Math.abs(to - from), negative, outer: !stacked },
    ];
  });
  if (stacked)
    for (const negative of [true, false]) {
      const last = bars.findLast((bar) => bar.negative === negative && bar.height > 0);
      if (last) last.outer = true;
    }
  return bars;
}

/** Writes a chart's numbers as the locale does. */
export function chartFormat(
  locale: string | string[] | undefined,
  options: Intl.NumberFormatOptions | undefined,
): (value: number) => string {
  const format = new Intl.NumberFormat(locale, options);
  return (value) => format.format(value);
}

/** What the chart says at one of its labels. */
export function readChart(
  labels: readonly string[],
  series: readonly ChartSeries[],
  index: number | undefined,
  format: (value: number) => string,
): ChartReading | undefined {
  if (index === undefined || index >= labels.length) return undefined;
  return {
    label: labels[index],
    items: series.map(({ key, label, color, values }) => {
      const value = values[index] ?? null;
      return { key, label, color, value, text: isNumber(value) ? format(value) : "–" };
    }),
  };
}

/** A reading as a sentence for a screen reader. A single series is named by the chart. */
export const describeReading = (reading: ChartReading | undefined, noValue: string): string =>
  reading
    ? `${reading.label}: ${reading.items
        .map(({ label, value, text }) => {
          const said = value === null ? noValue : text;
          return reading.items.length > 1 ? `${label} ${said}` : said;
        })
        .join(", ")}`
    : "";

/** Which label's band the pointer is in. */
export function indexAtPointer(event: PointerEvent, length: number): number {
  const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const index = Math.floor(((event.clientX - left) / width) * length);
  return Math.min(Math.max(index, 0), length - 1);
}
