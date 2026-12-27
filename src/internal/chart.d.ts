// Generated from chart.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function chartScale(series: import("./impl/chart.ts").ChartSeries[], stacked: boolean, min: number | undefined, max: number | undefined, count: number): import("./impl/chart.ts").ChartScale;
export declare function chartPosition(scale: import("./impl/chart.ts").ChartScale, value: number): number;
export declare function chartMiddle(index: number, length: number): number;
export declare function linePath(values: (number | null)[], length: number, scale: import("./impl/chart.ts").ChartScale): string;
export declare function areaPath(values: (number | null)[], length: number, scale: import("./impl/chart.ts").ChartScale): string;
export declare function chartBars(series: import("./impl/chart.ts").ChartSeries[], index: number, stacked: boolean, scale: import("./impl/chart.ts").ChartScale): import("./impl/chart.ts").ChartBar[];
export declare function chartFormat(locale: string | string[] | undefined, options: Intl.NumberFormatOptions | undefined): (value: number) => string;
export declare function readChart(labels: string[], series: import("./impl/chart.ts").ChartSeries[], index: number | undefined, format: (value: number) => string): import("./impl/chart.ts").ChartReading | undefined;
export declare function describeReading(reading: import("./impl/chart.ts").ChartReading | undefined, noValue: string): string;
export declare function indexAtPointer(event: PointerEvent, length: number): number;
