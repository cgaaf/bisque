// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { WaterfallSpan, WaterfallRange } from "../../src/internal/waterfall.d.ts";
import { type Tree, type TreeOptions } from "../tree/tree.tsx";
import { type DivProps, type SpanProps, type TreeRow } from "../types.tsx";
export type WaterfallTime = {
    time: number;
    label: string;
};
export type WaterfallOptions = {
    range?: [start: number, end: number];
    maxTicks?: number;
    format?: (milliseconds: number) => string;
    locale?: string;
    getBarLabel?: (span: WaterfallSpan, start: string, duration: string) => string;
} & TreeOptions;
export type Waterfall = {
    tree: Tree;
    rows: TreeRow[];
    range: WaterfallRange;
    ticks: WaterfallTime[];
    origin: number;
    barLabel: (row: TreeRow) => string;
};
export declare function createWaterfall(spans: Accessor<WaterfallSpan[]>, options: Accessor<WaterfallOptions>): Accessor<Waterfall>;
export declare const waterfall: import("solid-js").Context<Accessor<Waterfall>>;
export type WaterfallRootProps = {
    waterfall: Waterfall;
} & DivProps;
export declare function WaterfallRoot(props: WaterfallRootProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallHeader(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallColumnHeader(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallAxis(props: DivProps): import("@solidjs/web").JSX.Element;
export type WaterfallTickProps = {
    time: number;
} & SpanProps;
export declare function WaterfallTick(props: WaterfallTickProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallMark(props: WaterfallTickProps): import("@solidjs/web").JSX.Element;
export type WaterfallRowProps = {
    row: TreeRow;
} & DivProps;
export declare function WaterfallRow(props: WaterfallRowProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallRowHeader(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallToggle(props: SpanProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallCell(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function WaterfallBar(props: DivProps): import("@solidjs/web").JSX.Element;
