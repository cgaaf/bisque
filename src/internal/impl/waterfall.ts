// The time axis of a waterfall: where a span's bar goes on it, round times for its ticks, and how a time reads. Pure.
// `../waterfall.d.rx` declares how `.rx` may call it.
import type { TreeNode } from "./tree.ts";

/** A span, in milliseconds, with those it started. A tree's item: see TreeNode. */
export interface WaterfallSpan extends TreeNode {
  start: number;
  duration: number;
  children?: WaterfallSpan[];
}
/** The span that a tree's row is of: the tree gives back the item it was given. */
export function spanOf(item: TreeNode): WaterfallSpan {
  return item as WaterfallSpan;
}

export type WaterfallRange = [start: number, end: number];

/** From the earliest start to the latest end, of the spans inside others too. */
export function fullRange(spans: WaterfallSpan[]): WaterfallRange {
  let start = Infinity;
  let end = -Infinity;
  const visit = (siblings: WaterfallSpan[]) => {
    for (const span of siblings) {
      start = Math.min(start, span.start);
      end = Math.max(end, span.start + span.duration);
      if (span.children) visit(span.children);
    }
  };
  visit(spans);
  return start <= end ? [start, end] : [0, 0];
}

/** Where a time is on the axis, in percent: below 0 or above 100 when it is outside. */
export function positionOf(time: number, [start, end]: WaterfallRange): number {
  return end > start ? ((time - start) / (end - start)) * 100 : 0;
}

const within = (percent: number) => Math.min(100, Math.max(0, percent));

export type WaterfallBarPlace = { start: number; size: number; isOutside: boolean };

/** What of a span is on the axis, in percent. Of one outside of it, nothing, at the nearest end. */
export function barOf(span: TreeNode, range: WaterfallRange): WaterfallBarPlace {
  const { start, duration } = spanOf(span);
  const from = within(positionOf(start, range));
  const size = within(positionOf(start + duration, range)) - from;
  // A moment has no size inside the range either.
  const isOutside = duration > 0 ? size === 0 : start < range[0] || start > range[1];
  return { start: from, size, isOutside };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The round steps that aren't 1, 2 or 5 times a power of ten. */
const STEPS = [15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10_800, 21_600, 43_200, 86_400].map(
  (seconds) => seconds * SECOND,
);

/** The next 1, 2 or 5 times a power of ten. */
function decimal(size: number): number {
  const power = 10 ** Math.floor(Math.log10(size));
  return [1, 2, 5, 10].map((times) => times * power).find((step) => step >= size * (1 - 1e-9))!;
}

/** The smallest round step that at most `most` ticks are apart on the axis. */
export function stepOf([start, end]: WaterfallRange, most: number): number {
  // One more fits when the first is right at the start.
  const least = (end - start) / Math.max(1, most - 1);
  if (least <= 10 * SECOND) return least > 0 ? decimal(least) : 1;
  return STEPS.find((round) => round >= least) ?? DAY * decimal(least / DAY);
}

/** At most `most` round times on the axis, counted from `origin`. */
export function ticksOf(range: WaterfallRange, origin: number, most: number): number[] {
  const [start, end] = range;
  if (end <= start || most < 1) return [];
  const step = stepOf(range, most);
  const first = Math.ceil((start - origin) / step - 1e-9);
  const last = Math.floor((end - origin) / step + 1e-9);
  return Array.from({ length: Math.min(most, last - first + 1) }, (_, i) => origin + (first + i) * step);
}

const UNITS = [
  ["hour", HOUR],
  ["minute", MINUTE],
  ["second", SECOND],
] as const;

/**
 * A length of time, in the largest unit it has one of: "340 ms", "1.2 sec", "3.5 min". Times that are `step` apart, if
 * given, read differently: a unit in which that takes more than two decimals is too large.
 */
export function formatTime(
  milliseconds: number,
  step: number | undefined,
  locale: string | undefined,
): string {
  const [unit, size] = UNITS.find(([, large]) => {
    if (Math.abs(milliseconds) < large) return false;
    const parts = ((step ?? large) / large) * 100;
    return parts >= 1 && Math.abs(parts - Math.round(parts)) < 1e-6;
  }) ?? ["millisecond", 1];
  const maximumFractionDigits = Math.max(2, Math.ceil(-Math.log10((step ?? size) / size)));
  return new Intl.NumberFormat(locale, { style: "unit", unit, maximumFractionDigits }).format(
    milliseconds / size,
  );
}
