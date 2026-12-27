// Generated from src/waterfall/waterfall.rx: change that.

// Spans of time on a shared axis: a trace, a page's requests, the steps of a build. The WAI-ARIA Authoring Practices
// treegrid pattern, moving by row.
//
// It is a Tree (../tree/tree.rx) with columns: the spans are the tree's items, and selection, focus, the keyboard and
// opening and closing are the tree's. This adds the grid's roles and where each bar is on the axis, for CSS to place.
import { createContext, createMemo, useContext, type Accessor } from "solid-js";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import {
  spanOf,
  fullRange,
  positionOf,
  barOf,
  stepOf,
  ticksOf,
  formatTime,
} from "../../src/internal/impl/waterfall.ts";
import type { WaterfallSpan, WaterfallRange } from "../../src/internal/waterfall.d.ts";
import {
  createTree,
  treeRoot,
  treeItem,
  treeItemToggle,
  tree,
  treeItemState,
  type Tree,
  type TreeOptions,
} from "../tree/tree.tsx";
import { type DivProps, type SpanProps, type PartProps, type TreeRow } from "../types.tsx";

export type WaterfallTime = { time: number; label: string };

export type WaterfallOptions = {
  // The stretch of time the axis shows, in milliseconds. Default: from the earliest start to the latest end.
  range?: [start: number, end: number];
  // The most ticks there can be. They are at round times, so there may be fewer. Default: 6.
  maxTicks?: number;
  // How a time reads, in milliseconds since the earliest start, or a duration. Default: "340 ms", "1.2 sec".
  format?: (milliseconds: number) => string;
  // The locale of the default format. Default: the browser's.
  locale?: string;
  // What screen readers hear for a bar. Default: "Starts at 120 ms, lasts 340 ms".
  getBarLabel?: (span: WaterfallSpan, start: string, duration: string) => string;
} & TreeOptions;

export type Waterfall = {
  // The spans as a tree: `tree.toggle(key)`, `tree.setExpanded(keys)`, `tree.selection`.
  tree: Tree;
  // The spans that show, in order. Loop over a keyed equation of them: `rows key key = waterfall.rows`.
  rows: TreeRow[];
  range: WaterfallRange;
  // The round times on the axis.
  ticks: WaterfallTime[];
  // The earliest start, which the times that are read count from.
  origin: number;
  barLabel: (row: TreeRow) => string;
};

function defaultBarLabel(span: WaterfallSpan, start: string, duration: string): string {
  return `Starts at ${start}, lasts ${duration}`;
}

// The state of a waterfall, for WaterfallRoot. `spans` is nested data: `{ key, label, start, duration, children }`.
export function createWaterfall(
  spans: Accessor<WaterfallSpan[]>,
  options: Accessor<WaterfallOptions>,
): Accessor<Waterfall> {
  function format(milliseconds: number, apart: number | undefined): string {
    return options().format
      ? options().format!(milliseconds)
      : formatTime(milliseconds, apart, options().locale);
  }
  function barLabel(row: TreeRow): string {
    return getBarLabel()(
      spanOf(row.item),
      format(spanOf(row.item).start - origin(), step()),
      format(spanOf(row.item).duration, undefined),
    );
  }
  const spanTree = createTree(spans, options);
  const whole = createMemo(() => fullRange(spans()));
  const origin = createMemo(() => whole()[0]);
  const range = createMemo(() => options().range ?? whole());
  const maxTicks = createMemo(() => options().maxTicks ?? 6);
  const step = createMemo(() => stepOf(range(), maxTicks()));
  const getBarLabel = createMemo(() => options().getBarLabel ?? defaultBarLabel);
  const ticks = createMemo(() =>
    ticksOf(range(), origin(), maxTicks()).map((time) => ({
      time: time,
      label: format(time - origin(), step()),
    })),
  );
  return createMemo<Waterfall>(() => ({
    tree: spanTree(),
    rows: spanTree().rows,
    range: range(),
    ticks: ticks(),
    origin: origin(),
    barLabel: barLabel,
  }));
}

export const waterfall = createContext<Accessor<Waterfall>>();

export type WaterfallRootProps = {
  // The waterfall, from `createWaterfall`.
  waterfall: Waterfall;
} & DivProps;

// The grid. Name it with `aria-label`.
export function WaterfallRoot(props: WaterfallRootProps) {
  const given = createMemo(() => props.waterfall);
  const list = treeRoot(createMemo(() => given().tree));
  const own = createMemo(() => mergeProps(list(), { role: "treegrid" }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["waterfall"]));
  return (
    <WaterfallProvider value={given}>
      <TreeProvider value={createMemo(() => given().tree)}>
        <div {...merged()}>{props.children}</div>
      </TreeProvider>
    </WaterfallProvider>
  );
}

// The row of column headers. It is no Tab stop.
export function WaterfallHeader(props: DivProps) {
  const merged = createMemo(() => mergeProps({ role: "row" }, props));
  return <div {...merged()}>{props.children}</div>;
}

export function WaterfallColumnHeader(props: DivProps) {
  const merged = createMemo(() => mergeProps({ role: "columnheader" }, props));
  return <div {...merged()}>{props.children}</div>;
}

// Holds the ticks. Screen readers hear each bar's own times instead.
export function WaterfallAxis(props: DivProps) {
  const merged = createMemo(() =>
    mergeProps({ "aria-hidden": "true", style: { position: "relative" } }, props),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type WaterfallTickProps = {
  // When it is, in milliseconds, on the spans' clock.
  time: number;
} & SpanProps;

function atTime(w: Accessor<Waterfall>, time: Accessor<number>): Accessor<PartProps> {
  const position = createMemo(() => positionOf(time(), w().range));
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    hidden: position() < 0 || position() > 100 ? true : undefined,
    style: { position: "absolute", "inset-inline-start": `${position()}%` },
  }));
}

// One time on the axis, from `waterfall.ticks` or your own. It is placed at that time.
export function WaterfallTick(props: WaterfallTickProps) {
  const w = useContext(waterfall);
  const own = atTime(
    w,
    createMemo(() => props.time),
  );
  const merged = createMemo(() => mergePropsExcept(own(), props, ["time"]));
  return <span {...merged()}>{props.children}</span>;
}

// A moment across the rows, such as when the page was ready: a line, placed at that time in the element around it.
export function WaterfallMark(props: WaterfallTickProps) {
  const w = useContext(waterfall);
  const own = atTime(
    w,
    createMemo(() => props.time),
  );
  const merged = createMemo(() => mergePropsExcept(own(), props, ["time"]));
  return <span {...merged()}>{props.children}</span>;
}

export type WaterfallRowProps = {
  // The row to render, from `waterfall.rows`.
  row: TreeRow;
} & DivProps;

// One span. A press selects it, and Right and Left open and close it.
export function WaterfallRow(props: WaterfallRowProps) {
  const w = useContext(waterfall);
  const t = useContext(tree);
  const toggle = createMemo(() => t().toggle);
  const row = createMemo(() => props.row);
  const item = treeItem(t, row);
  const bar = createMemo(() => barOf(row().item, w().range));
  const own = createMemo(() =>
    mergeProps(item(), {
      role: "row",
      "data-outside": bar().isOutside ? "" : undefined,
      style: { "--waterfall-start": `${bar().start}%`, "--waterfall-size": `${bar().size}%` },
    }),
  );
  const merged = createMemo(() => mergePropsExcept(own(), props, ["row"]));
  return (
    <TreeItemStateProvider value={createMemo(() => ({ row: props.row, toggle: toggle() }))}>
      <div {...merged()}>{props.children}</div>
    </TreeItemStateProvider>
  );
}

// The cell that names the span.
export function WaterfallRowHeader(props: DivProps) {
  const merged = createMemo(() => mergeProps({ role: "rowheader" }, props));
  return <div {...merged()}>{props.children}</div>;
}

// Opens and closes its span with a press, without selecting it. For the pointer only, as TreeItemToggle is.
export function WaterfallToggle(props: SpanProps) {
  const c = useContext(treeItemState);
  const own = treeItemToggle(c);
  const merged = createMemo(() => mergeProps(own(), props));
  return <span {...merged()}>{props.children}</span>;
}

// Any other column.
export function WaterfallCell(props: DivProps) {
  const merged = createMemo(() => mergeProps({ role: "gridcell" }, props));
  return <div {...merged()}>{props.children}</div>;
}

// The cell on the axis. Draw the bar in it with `--waterfall-start` and `--waterfall-size`, in a `::before`.
export function WaterfallBar(props: DivProps) {
  const w = useContext(waterfall);
  const c = useContext(treeItemState);
  const label = createMemo(() => w().barLabel(c().row));
  const merged = createMemo(() =>
    mergeProps({ role: "gridcell", "aria-label": label(), style: { position: "relative" } }, props),
  );
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const TreeProvider = tree;
const WaterfallProvider = waterfall;
const TreeItemStateProvider = treeItemState;
