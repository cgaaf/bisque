// Generated from src: change that.

export type ChartSeries = {
    key: string;
    label: string;
    /** One for each of the chart's labels. `null` is a gap. */
    values: (number | null)[];
    /** Its `--chart-color`: any CSS color. */
    color?: string | undefined;
};
export type ChartScale = {
    low: number;
    high: number;
    ticks: number[];
};
export type ChartReading = {
    label: string;
    items: {
        key: string;
        label: string;
        color: string | undefined;
        value: number | null;
        text: string;
    }[];
};
/**
 * The axis: about `count` round steps that hold every value. It starts at 0 unless `min` says otherwise. `min` and `max`
 * are its ends as long as the values are between them.
 */
export declare function chartScale(series: readonly ChartSeries[], stacked: boolean, min: number | undefined, max: number | undefined, count: number): ChartScale;
/** Where a value is, in percent from the bottom. */
export declare const chartPosition: ({ low, high }: ChartScale, value: number) => number;
/** Where the middle of a label's band is, in percent from the left. */
export declare const chartMiddle: (index: number, length: number) => number;
/** The `d` of a series' line, broken where a value is missing. */
export declare const linePath: (values: readonly (number | null)[], length: number, scale: ChartScale) => string;
/** The `d` of the area between the line and 0, or the end of the axis nearest to it. */
export declare function areaPath(values: readonly (number | null)[], length: number, scale: ChartScale): string;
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
export declare function chartBars(series: readonly ChartSeries[], index: number, stacked: boolean, scale: ChartScale): ChartBar[];
/** Writes a chart's numbers as the locale does. */
export declare function chartFormat(locale: string | string[] | undefined, options: Intl.NumberFormatOptions | undefined): (value: number) => string;
/** What the chart says at one of its labels. */
export declare function readChart(labels: readonly string[], series: readonly ChartSeries[], index: number | undefined, format: (value: number) => string): ChartReading | undefined;
/** A reading as a sentence for a screen reader. A single series is named by the chart. */
export declare const describeReading: (reading: ChartReading | undefined, noValue: string) => string;
/** Which label's band the pointer is in. */
export declare function indexAtPointer(event: PointerEvent, length: number): number;
