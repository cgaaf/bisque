// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ChartReading, type ChartScale, type ChartSeries, type DivProps, type InputProps, type PartProps, type TableProps } from "../types.tsx";
export type ChartContext = {
    labels: string[];
    places: number[];
    series: ChartSeries[];
    scale: ChartScale;
    stacked: boolean;
    format: (value: number) => string;
    active: number | undefined;
    reading: ChartReading | undefined;
    setActive: (index: number | undefined) => void;
    setPointed: (index: number | undefined) => void;
    names: PartProps;
};
export declare const chart: import("solid-js").Context<Accessor<ChartContext>>;
export type ChartRootProps = {
    labels: string[];
    series: ChartSeries[];
    min?: number;
    max?: number;
    tickCount?: number;
    stacked?: boolean;
    format?: Intl.NumberFormatOptions;
    locale?: string | string[];
} & DivProps;
export declare function ChartRoot(props: ChartRootProps): import("@solidjs/web").JSX.Element;
export declare function ChartPlot(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function ChartGrid(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function ChartYAxis(props: Omit<DivProps, "children">): import("@solidjs/web").JSX.Element;
export type ChartXAxisProps = {
    every?: number;
} & Omit<DivProps, "children">;
export declare function ChartXAxis(props: ChartXAxisProps): import("@solidjs/web").JSX.Element;
export type ChartMarkProps = {
    series: string;
} & Omit<PartProps, "series">;
export declare function ChartLine(props: ChartMarkProps): import("@solidjs/web").JSX.Element;
export declare function ChartArea(props: ChartMarkProps): import("@solidjs/web").JSX.Element;
export declare function ChartDot(props: ChartMarkProps): import("@solidjs/web").JSX.Element;
export type ChartColumnsProps = {
    series?: string[];
} & Omit<DivProps, "children">;
export declare function ChartColumns(props: ChartColumnsProps): import("@solidjs/web").JSX.Element;
export declare function ChartCursor(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function ChartTooltip(props: DivProps): import("@solidjs/web").JSX.Element;
export type ChartSliderProps = {
    noValueText?: string;
} & Omit<InputProps, "type" | "min" | "max" | "step" | "value" | "children">;
export declare function ChartSlider(props: ChartSliderProps): import("@solidjs/web").JSX.Element;
export declare function ChartTable(props: Omit<TableProps, "children">): import("@solidjs/web").JSX.Element;
