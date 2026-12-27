// Generated from chart.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/chart.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["chartScale"], (series: import("./impl/chart.ts").ChartSeries[], stacked: boolean, min: number | undefined, max: number | undefined, count: number) => import("./impl/chart.ts").ChartScale>,
  Conforms<Implementation["chartPosition"], (scale: import("./impl/chart.ts").ChartScale, value: number) => number>,
  Conforms<Implementation["chartMiddle"], (index: number, length: number) => number>,
  Conforms<Implementation["linePath"], (values: (number | null)[], length: number, scale: import("./impl/chart.ts").ChartScale) => string>,
  Conforms<Implementation["areaPath"], (values: (number | null)[], length: number, scale: import("./impl/chart.ts").ChartScale) => string>,
  Conforms<Implementation["chartBars"], (series: import("./impl/chart.ts").ChartSeries[], index: number, stacked: boolean, scale: import("./impl/chart.ts").ChartScale) => import("./impl/chart.ts").ChartBar[]>,
  Conforms<Implementation["chartFormat"], (locale: string | string[] | undefined, options: Intl.NumberFormatOptions | undefined) => (value: number) => string>,
  Conforms<Implementation["readChart"], (labels: string[], series: import("./impl/chart.ts").ChartSeries[], index: number | undefined, format: (value: number) => string) => import("./impl/chart.ts").ChartReading | undefined>,
  Conforms<Implementation["describeReading"], (reading: import("./impl/chart.ts").ChartReading | undefined, noValue: string) => string>,
  Conforms<Implementation["indexAtPointer"], (event: PointerEvent, length: number) => number>,
];
