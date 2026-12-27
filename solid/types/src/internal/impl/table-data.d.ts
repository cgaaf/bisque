// Generated from src: change that.

type Any = any;
/** Nothing to sort, search or count: these go last, whichever way a column is sorted. */
export declare function isEmpty(value: unknown): boolean;
/** The order two values have by default: numbers and dates by size, text as a person would sort it. */
export declare function compareValues(a: Any, b: Any): number;
export type Ranks = {
    /** Each row's place among the column's distinct values; `count` for an empty value. */
    of: Uint32Array;
    count: number;
};
/** Numbers a column's values in order. Values that compare as equal get the same number. */
export declare function rankValues(values: readonly unknown[], compare?: typeof compareValues): Ranks;
/** `rows` ordered by a column. Rows that tie keep the order they came in, so sorting by several columns is this
 * once for each, the least important first. */
export declare function sortByRank(rows: Uint32Array, { of, count }: Ranks, descending: boolean): Uint32Array;
/** Text as it is searched: without case or accents. */
export declare function fold(text: string): string;
export type Test = (value: Any, row: Any) => boolean;
/** Whether a filter's value filters anything: `undefined`, `""`, `[]` and `{}` don't. */
export declare function isFiltering(query: unknown): boolean;
/**
 * What a filter value means when its column has no `filter` of its own, by its type: text is looked for in the
 * value, `{ min, max }` is a range (either end may be left out), a list matches any of its values, and anything
 * else matches what equals it. A cell that holds a list matches when any of its values does.
 */
export declare function defaultTest(query: Any): Test;
/** 1 for each row that passes every one of `masks`, all of them when there are none. */
export declare function passAll(count: number, masks: readonly Uint8Array[]): Uint8Array;
/** The rows a mask lets through, in order. */
export declare function rowsIn(mask: Uint8Array): Uint32Array;
/** The data as numbered rows. A tree is numbered depth first, so a row's descendants follow it: up to `end`. */
export type Nodes = {
    data: readonly Any[];
    tree?: {
        /** -1 at the top level. */
        parent: Int32Array;
        /** Where the row is among its siblings. */
        place: Uint32Array;
        depth: Uint32Array;
        end: Uint32Array;
    };
};
export declare function numberRows(roots: readonly Any[], subRows: ((row: Any) => readonly Any[] | undefined) | undefined): Nodes;
/** Lets through every row above one that passes, so that a match in a tree can be reached. */
export declare function keepParents(mask: Uint8Array, parent: Int32Array): Uint8Array;
/** What tells two values apart when they are grouped or counted: two dates of the same instant are one. */
export declare function identity(value: Any): string | number | bigint | boolean | undefined;
/** Rows that share a value. Its number is one past the data's, in the order of `Arranged.groups`. */
export type Group = {
    id: string;
    /** The column grouped by. */
    column: string;
    value: unknown;
    depth: number;
    /** The rows in it, at the top level of the data, in order. */
    rows: Uint32Array;
    groups: Group[];
};
/** Splits sorted rows into nested groups, one level per column; groups come in the order of their first rows. Values
 * that read the same are one group, 1 and "1" too: its id is what `expanded` holds. */
export declare function groupRows(rows: Uint32Array, columns: readonly string[], valuesOf: (column: string) => readonly unknown[], above?: string, depth?: number): Group[];
/** What the table's body shows, top to bottom: row numbers, and group numbers from `data.length` on. The rows in
 * `elsewhere` are left out, with what is under them. */
export declare function arrange(sorted: Uint32Array, nodes: Nodes, roots: readonly (number | Group)[], groupNumber: (group: Group) => number, isOpen: (number: number) => boolean, elsewhere?: ReadonlySet<number>): Uint32Array;
/** How often each value occurs in `rows`, most frequent first; each value of a cell that holds a list counts. */
export declare function countValues(rows: Uint32Array, values: readonly unknown[]): Map<unknown, number>;
/** The smallest and largest value, or undefined when every one is empty. */
export declare function rangeOf(values: readonly unknown[]): {
    min: Any;
    max: Any;
} | undefined;
/** The ways to sum up a group's values, by name. Empty values are left out, except by `count`. */
export declare const aggregates: Record<string, (values: Any[]) => unknown>;
export {};
