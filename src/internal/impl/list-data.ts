// Moving through, and selecting from, a list held as data: what the primitives in src/primitives/ share with the
// families whose items are read from the DOM. Pure, so a row needn't be rendered to be reached or selected.

export interface ListItem {
  key: string;
  label?: string;
  disabled?: boolean;
}

/**
 * The keys from `from` to `to`, both included, in the list's order whichever comes first: a range from an anchor.
 * When `from` isn't in the list (it was removed or disabled), the range is `to` alone.
 */
export function rangeBetween(keys: string[], from: string, to: string): string[] {
  const end = keys.indexOf(to);
  if (end === -1) return [];
  const start = keys.indexOf(from);
  if (start === -1) return [to];
  return keys.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/** The keys of the items that aren't disabled, in order. */
export function enabledKeys(items: ListItem[]): string[] {
  return items.filter((item) => !item.disabled).map((item) => item.key);
}

/** `selected`, and after it the keys of `added` it didn't have. */
export function withKeys(selected: string[], added: string[]): string[] {
  return [...new Set([...selected, ...added])];
}

/** `selected` without the keys of `removed`. */
export function withoutKeys(selected: string[], removed: string[]): string[] {
  const gone = new Set(removed);
  return selected.filter((key) => !gone.has(key));
}

/** Whether a key is one of `keys`, answered without a walk of the list for each row that asks. */
export function keyTest(keys: string[]): (key: string) => boolean {
  const set = new Set(keys);
  return (key) => set.has(key);
}

/** The first enabled item from `start`, going by `step` (1 or -1), or -1. */
function enabledFrom(items: ListItem[], start: number, step: 1 | -1): number {
  for (let index = start; index >= 0 && index < items.length; index += step) {
    if (!items[index].disabled) return index;
  }
  return -1;
}

/** The enabled item nearest to `index`, the one after it when two are as near; -1 when none is enabled. */
function nearestEnabled(items: ListItem[], index: number): number {
  const start = Math.min(Math.max(index, 0), items.length - 1);
  const after = enabledFrom(items, start, 1);
  const before = enabledFrom(items, start, -1);
  if (after === -1 || before === -1) return Math.max(after, before);
  return after - start <= start - before ? after : before;
}

export type Move = "next" | "previous" | "first" | "last" | "page-next" | "page-previous";

/**
 * The item a move from `index` lands on: always an enabled one, or -1 when there is none. With `loop`, `next` and
 * `previous` go round the ends; without it they stay. A page is `page` rows, and stops at the last enabled item.
 */
export function movedIndex(
  items: ListItem[],
  index: number,
  move: Move,
  loop: boolean,
  page: number,
): number {
  const first = enabledFrom(items, 0, 1);
  const last = enabledFrom(items, items.length - 1, -1);
  if (first === -1 || move === "first") return first;
  if (move === "last") return last;
  const forward = move === "next" || move === "page-next";
  if (move === "next" || move === "previous") {
    const next = enabledFrom(items, index + (forward ? 1 : -1), forward ? 1 : -1);
    if (next !== -1) return next;
    return loop === forward ? first : last;
  }
  // The row a page away, or the nearest enabled one to it that is still in the direction of the move.
  const target = Math.min(Math.max(index + (forward ? page : -page), 0), items.length - 1);
  const short = enabledFrom(items, target, forward ? -1 : 1);
  if (short !== -1 && (forward ? short > index : short < index)) return short;
  const beyond = enabledFrom(items, target, forward ? 1 : -1);
  return beyond === -1 ? (forward ? last : first) : beyond;
}

export interface ActiveItem {
  key: string | undefined;
  /** Where it is in the list; -1 when nothing is active. */
  index: number;
}

/**
 * Which item is active once the list has changed. It is still the same one, wherever it moved to. If it is gone or
 * disabled, the first of its `successors` that is in the list and enabled takes over, else the nearest enabled item
 * to where it was; with none before it, the first enabled one is.
 */
export function activeItem(
  items: ListItem[],
  before: ActiveItem | undefined,
  successors?: (key: string) => string[],
): ActiveItem {
  const placeOf = (key: string) => items.findIndex((item) => item.key === key && !item.disabled);
  let index = -1;
  if (before?.key !== undefined) {
    index = placeOf(before.key);
    if (index === -1)
      index =
        successors?.(before.key)
          .map(placeOf)
          .find((place) => place !== -1) ?? -1;
  }
  if (index === -1) index = nearestEnabled(items, before ? before.index : 0);
  return { key: items[index]?.key, index };
}

/** The furthest a list of equal rows scrolls to: past it (the list has just shrunk) there would be no row in view. */
function clampedTop(top: number, height: number, rowHeight: number, count: number): number {
  return Math.min(Math.max(top, 0), Math.max(0, count * rowHeight - height));
}

/** The first row to render of `count` rows of `rowHeight`, scrolled to `top` in a viewport of `height`. */
export function firstRow(
  top: number,
  height: number,
  rowHeight: number,
  count: number,
  overscan: number,
): number {
  const row = Math.floor(clampedTop(top, height, rowHeight, count) / rowHeight);
  return Math.min(Math.max(row - overscan, 0), count);
}

/** The row after the last one to render: see `firstRow`. */
export function endRow(
  top: number,
  height: number,
  rowHeight: number,
  count: number,
  overscan: number,
): number {
  const row = Math.ceil((clampedTop(top, height, rowHeight, count) + height) / rowHeight);
  return Math.min(Math.max(row + overscan, 0), count);
}

/** The rows from `start` to `end`, and `keep` in its place in the order when it is a row outside them. */
export function renderedRows(start: number, end: number, keep: number | undefined, count: number): number[] {
  const rows = Array.from({ length: end - start }, (_, offset) => start + offset);
  if (keep === undefined || keep < 0 || keep >= count || (keep >= start && keep < end)) return rows;
  return keep < start ? [keep, ...rows] : [...rows, keep];
}

/**
 * `rows`, with each row that is as it was in `before` replaced by that same object, and `before` itself when every
 * one is: what is computed from them isn't computed again.
 */
export function keptRows<T extends { key: string }>(rows: T[], before: T[] | undefined): T[] {
  if (!before) return rows;
  const old = new Map(before.map((row) => [row.key, row]));
  const kept = rows.map((row) => {
    const was = old.get(row.key);
    const names = Object.keys(row) as (keyof T)[];
    return was && names.every((name) => was[name] === row[name]) ? was : row;
  });
  return kept.length === before.length && kept.every((row, at) => row === before[at]) ? before : kept;
}

/**
 * Typeahead over any list. Returns `find`, which takes a printable key and gives the index of the next item whose
 * label starts with what was typed, and `reset`, which starts a new search. An item that can't be found has no label.
 *
 * Typing within 500 ms of the last key extends the search; the same letter again cycles through the items that
 * start with it. The search starts after `index`, the current item (-1 for none).
 */
export function createLabelSearch(): [
  (key: string, count: number, index: number, labelAt: (index: number) => string | undefined) => number,
  () => void,
] {
  let typed = "";
  let typedAt = 0;
  const find = (
    key: string,
    count: number,
    index: number,
    labelAt: (index: number) => string | undefined,
  ) => {
    const now = Date.now();
    typed = now - typedAt > 500 ? key : typed + key;
    typedAt = now;
    const repeated = Array.from(typed).every((character) => character === typed[0]);
    const query = (repeated ? typed[0] : typed).toLowerCase();
    const from = repeated ? index + 1 : Math.max(index, 0);
    for (let step = 0; step < count; step += 1) {
      const candidate = (from + step) % count;
      if (labelAt(candidate)?.toLowerCase().startsWith(query)) return candidate;
    }
    return -1;
  };
  const reset = () => {
    typed = "";
    typedAt = 0;
  };
  return [find, reset];
}
