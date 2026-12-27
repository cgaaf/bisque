// Where everything in a schedule is, and which of it is in view: arithmetic only, on what ./schedule.ts has measured.
//
// A row is as high as its fullest cell, and a cell as high as what it holds, whose heights aren't known until they have
// been rendered (a label may take one line or two). So a height is an estimate until it is measured, and one rule
// keeps an estimate from ever moving something that is seen: where the view cuts through a row, everything above the
// view in that row has been measured. `window` asks for what is missing by rendering a cell from its first item.

/** The keys of a schedule's rows, of each row's cells, and of each cell's items. */
export type Grid = {
  rows: readonly string[];
  cells: (row: number) => readonly string[];
  items: (cell: string) => readonly string[];
};

export type View = { top: number; height: number };
/** The items a cell renders: from `start` up to `end`, and `kept`, one outside of them that has to stay. The room of
 * those left out is `before` and `after`, in pixels. */
export type CellWindow = { start: number; end: number; kept: number; before: number; after: number };
export type RowWindow = { row: number; cells: CellWindow[] };
export type Window = { rows: RowWindow[]; before: number; after: number };
/** An item: its row, its cell and its place in it. */
export type Spot = { row: number; cell: string; index: number };
/** What has to be rendered in view or not: an item, and what an animation still shows. */
export type Extra = { kept?: Spot; held?: Window };

/** What has been measured, and what to reckon with where nothing has. */
export class Sizes {
  /** The height of an item that hasn't been measured. */
  estimate: number;
  readonly heights = new Map<string, number>();
  /** From the top of a cell to its first item: a day's number, say. The last one measured stands for the others. */
  readonly heads = new Map<string, number>();
  head = 0;
  /** What a row is higher than its fullest cell. */
  readonly feet = new Map<string, number>();
  /** The smallest foot and the lowest row there are, for a row that hasn't been measured. */
  foot = Infinity;
  lowest = 0;
  /** Between items, and between rows. */
  gap = 0;
  rowGap = 0;
  constructor(estimate: number) {
    this.estimate = estimate;
  }
  static key(cell: string, item: string): string {
    return `${cell}\n${item}`;
  }
}

/** The first index from 0 up to `count` that `test` holds for, where it holds for all after it; `count` if none. */
function firstWhere(count: number, test: (at: number) => boolean): number {
  let [low, high] = [0, count];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (test(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}

export class Layout {
  readonly grid: Grid;
  readonly sizes: Sizes;
  readonly #cells = new Map<string, { starts: Float64Array; known: number }>();
  #tops: Float64Array | undefined;
  constructor(grid: Grid, sizes: Sizes) {
    this.grid = grid;
    this.sizes = sizes;
  }
  /** To call when sizes have changed. */
  forget(): void {
    this.#cells.clear();
    this.#tops = undefined;
  }
  /** Where each item of a cell starts, with the end of them all (and a gap) last; and how many, from the first, have
   * been measured. */
  cell(cell: string): { starts: Float64Array; known: number } {
    let found = this.#cells.get(cell);
    if (!found) {
      const items = this.grid.items(cell);
      const { heights, estimate, gap } = this.sizes;
      const starts = new Float64Array(items.length + 1);
      let known = 0;
      items.forEach((item, at) => {
        const height = heights.get(Sizes.key(cell, item));
        if (height !== undefined && known === at) known++;
        starts[at + 1] = starts[at] + (height ?? estimate) + gap;
      });
      this.#cells.set(cell, (found = { starts, known }));
    }
    return found;
  }
  head(cell: string): number {
    return this.sizes.heads.get(cell) ?? this.sizes.head;
  }
  /** The height of a row's fullest cell. */
  content(row: number): number {
    const { gap } = this.sizes;
    let most = 0;
    for (const cell of this.grid.cells(row)) {
      const { starts } = this.cell(cell);
      const height = starts.length > 1 ? starts[starts.length - 1] - gap : 0;
      most = Math.max(most, this.head(cell) + height);
    }
    return most;
  }
  /** Where each row starts, with the end of them all (and a gap) last. */
  get tops(): Float64Array {
    if (this.#tops) return this.#tops;
    const { rows } = this.grid;
    const { feet, foot, lowest, rowGap } = this.sizes;
    const tops = new Float64Array(rows.length + 1);
    rows.forEach((key, row) => {
      const own = feet.get(key);
      const content = this.content(row);
      const height =
        own === undefined ? Math.max(content + (foot === Infinity ? 0 : foot), lowest) : content + own;
      tops[row + 1] = tops[row] + height + rowGap;
    });
    return (this.#tops = tops);
  }
  /** Where an item is in the rows, and how high. */
  place({ row, cell, index }: Spot): { top: number; height: number } {
    const { starts } = this.cell(cell);
    const top = this.tops[row] + this.head(cell) + starts[index];
    return { top, height: starts[index + 1] - starts[index] - this.sizes.gap };
  }

  /** What to render for a view of the rows, with `overscan` pixels beyond each edge. */
  window(view: View, overscan: number, { kept, held }: Extra = {}): Window {
    const { tops, grid } = this;
    const count = grid.rows.length;
    if (count === 0) return { rows: [], before: 0, after: 0 };
    // Held inside the rows there are: a schedule that has just got shorter hasn't scrolled back yet.
    const top = Math.max(0, Math.min(view.top, tops[count] - view.height)) - overscan;
    const bottom = Math.max(view.top, 0) + view.height + overscan;
    let first = Math.min(
      firstWhere(count, (row) => tops[row + 1] > top),
      count - 1,
    );
    let last = Math.max(
      first,
      firstWhere(count, (row) => tops[row] >= bottom),
    );
    if (first === last) last++;
    const wasHeld = new Map(held?.rows.map((each) => [each.row, each.cells]));
    if (held && held.rows.length > 0) {
      first = Math.min(first, held.rows[0].row);
      last = Math.max(last, held.rows.at(-1)!.row + 1);
    }

    const rowOf = (row: number): RowWindow => ({
      row,
      cells: grid.cells(row).map((cell, column) => {
        const { starts, known } = this.cell(cell);
        const items = starts.length - 1;
        const from = tops[row] + this.head(cell);
        let start = firstWhere(items, (at) => from + starts[at + 1] > top);
        let end = Math.max(
          start,
          firstWhere(items, (at) => from + starts[at] >= bottom),
        );
        const also = wasHeld.get(row)?.[column];
        if (also && also.end > also.start) {
          [start, end] =
            end > start ? [Math.min(start, also.start), Math.max(end, also.end)] : [also.start, also.end];
          end = Math.min(end, items);
        }
        if (end > start && known < start) start = 0;
        const stays =
          kept?.cell === cell && kept.row === row && (kept.index < start || kept.index >= end)
            ? kept.index
            : -1;
        // Out of view it doesn't matter where the kept one stands, so it goes next to the others.
        const room = stays < 0 ? 0 : starts[stays + 1] - starts[stays];
        const rest = starts[items] - starts[end];
        if (end === start) {
          const all = Math.max(0, starts[items] - room - (stays < 0 ? this.sizes.gap : 0));
          return { start, end, kept: stays, before: all, after: 0 };
        }
        return {
          start,
          end,
          kept: stays,
          before: starts[start] - (stays >= 0 && stays < start ? room : 0),
          after: rest - (stays >= end ? room : 0),
        };
      }),
    });

    const rows = Array.from({ length: last - first }, (_, at) => rowOf(first + at));
    let before = tops[first];
    let after = tops[count] - tops[last];
    if (kept && (kept.row < first || kept.row >= last)) {
      const height = tops[kept.row + 1] - tops[kept.row];
      if (kept.row < first) {
        rows.unshift(rowOf(kept.row));
        before -= height;
      } else {
        rows.push(rowOf(kept.row));
        after -= height;
      }
    }
    return { rows, before: Math.max(0, before), after: Math.max(0, after) };
  }
}

/** Halfway between two layouts of the same grid, as a movement has it when `done` of it is over. */
export class Between extends Layout {
  readonly #from: Layout;
  readonly #to: Layout;
  readonly #done: number;
  readonly #mixed = new Map<string, { starts: Float64Array; known: number }>();
  #mixedTops: Float64Array | undefined;
  constructor(from: Layout, to: Layout, done: number) {
    const sizes = new Sizes(to.sizes.estimate);
    super(to.grid, sizes);
    [this.#from, this.#to, this.#done] = [from, to, done];
    sizes.gap = this.#mix(from.sizes.gap, to.sizes.gap);
    sizes.rowGap = this.#mix(from.sizes.rowGap, to.sizes.rowGap);
  }
  #mix(from: number, to: number): number {
    return from + (to - from) * this.#done;
  }
  override cell(cell: string): { starts: Float64Array; known: number } {
    let found = this.#mixed.get(cell);
    if (!found) {
      const [from, to] = [this.#from.cell(cell).starts, this.#to.cell(cell).starts];
      found = { starts: from.map((start, at) => this.#mix(start, to[at])), known: to.length - 1 };
      this.#mixed.set(cell, found);
    }
    return found;
  }
  override head(cell: string): number {
    return this.#mix(this.#from.head(cell), this.#to.head(cell));
  }
  override get tops(): Float64Array {
    const { tops } = this.#to;
    return (this.#mixedTops ??= this.#from.tops.map((top, at) => this.#mix(top, tops[at])));
  }
}
