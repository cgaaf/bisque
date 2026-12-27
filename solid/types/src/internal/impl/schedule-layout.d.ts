// Generated from src: change that.

/** The keys of a schedule's rows, of each row's cells, and of each cell's items. */
export type Grid = {
    rows: readonly string[];
    cells: (row: number) => readonly string[];
    items: (cell: string) => readonly string[];
};
export type View = {
    top: number;
    height: number;
};
/** The items a cell renders: from `start` up to `end`, and `kept`, one outside of them that has to stay. The room of
 * those left out is `before` and `after`, in pixels. */
export type CellWindow = {
    start: number;
    end: number;
    kept: number;
    before: number;
    after: number;
};
export type RowWindow = {
    row: number;
    cells: CellWindow[];
};
export type Window = {
    rows: RowWindow[];
    before: number;
    after: number;
};
/** An item: its row, its cell and its place in it. */
export type Spot = {
    row: number;
    cell: string;
    index: number;
};
/** What has to be rendered in view or not: an item, and what an animation still shows. */
export type Extra = {
    kept?: Spot;
    held?: Window;
};
/** What has been measured, and what to reckon with where nothing has. */
export declare class Sizes {
    /** The height of an item that hasn't been measured. */
    estimate: number;
    readonly heights: Map<string, number>;
    /** From the top of a cell to its first item: a day's number, say. The last one measured stands for the others. */
    readonly heads: Map<string, number>;
    head: number;
    /** What a row is higher than its fullest cell. */
    readonly feet: Map<string, number>;
    /** The smallest foot and the lowest row there are, for a row that hasn't been measured. */
    foot: number;
    lowest: number;
    /** Between items, and between rows. */
    gap: number;
    rowGap: number;
    constructor(estimate: number);
    static key(cell: string, item: string): string;
}
export declare class Layout {
    #private;
    readonly grid: Grid;
    readonly sizes: Sizes;
    constructor(grid: Grid, sizes: Sizes);
    /** To call when sizes have changed. */
    forget(): void;
    /** Where each item of a cell starts, with the end of them all (and a gap) last; and how many, from the first, have
     * been measured. */
    cell(cell: string): {
        starts: Float64Array;
        known: number;
    };
    head(cell: string): number;
    /** The height of a row's fullest cell. */
    content(row: number): number;
    /** Where each row starts, with the end of them all (and a gap) last. */
    get tops(): Float64Array;
    /** Where an item is in the rows, and how high. */
    place({ row, cell, index }: Spot): {
        top: number;
        height: number;
    };
    /** What to render for a view of the rows, with `overscan` pixels beyond each edge. */
    window(view: View, overscan: number, { kept, held }?: Extra): Window;
}
/** Halfway between two layouts of the same grid, as a movement has it when `done` of it is over. */
export declare class Between extends Layout {
    #private;
    constructor(from: Layout, to: Layout, done: number);
    cell(cell: string): {
        starts: Float64Array;
        known: number;
    };
    head(cell: string): number;
    get tops(): Float64Array;
}
