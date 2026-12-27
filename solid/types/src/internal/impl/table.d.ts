// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type Group, type Nodes } from "./table-data.ts";
type Any = any;
export type ColumnDef = {
    /** Names the column. Default: `key`. */
    id?: string;
    /** The property of a row that the column shows. */
    key?: string;
    /** The column's value for a row, instead of `key`: what is sorted, filtered, grouped and summed up. */
    value?: (row: Any) => unknown;
    /** The value as text: what a cell shows and the search looks in. Not asked for an empty value, which has none.
     * `row` is undefined for a group's total. */
    text?: (value: Any, row: Any) => string;
    /** Yours: the table only hands these back. */
    header?: Any;
    footer?: Any;
    meta?: Any;
    /** Columns under this one: it is then a heading over them, and nothing else here applies. */
    columns?: readonly ColumnDef[];
    /** Orders two values, or `false`: the column can't be sorted. Default: text as people sort it, or by size. */
    sort?: boolean | ((a: Any, b: Any) => number);
    /** The direction of the first press. Default: "asc". */
    sortFirst?: "asc" | "desc";
    /** Whether a value passes the column's filter, or `false`: the column can't be filtered. Default: by the kind
     * of filter value: text is searched for, a list matches any of its values, `{ min, max }` is a range. */
    filter?: boolean | ((value: Any, query: Any, row: Any) => boolean);
    /** Whether the table's search looks in this column. Default: true. */
    search?: boolean;
    /** What a group's row and `column.total` show: a name, or a function of the values. */
    aggregate?: "count" | "sum" | "mean" | "median" | "min" | "max" | "range" | "unique" | ((values: Any[]) => unknown);
    /** Pixels. Without a width a column shares what the others leave. */
    width?: number;
    /** Default: 48. */
    minWidth?: number;
    maxWidth?: number;
    /** Whether it can be resized. Default: true. */
    resize?: boolean;
    /** Whether it can be hidden. Default: true. */
    hide?: boolean;
    /** Hidden, or pinned to an edge, from when the column first appears. The table's state decides after that, and from
     * the start when `state` or `defaultState` gives it. */
    hidden?: boolean;
    pin?: "start" | "end";
    align?: "start" | "center" | "end";
    /** Joins the cells of rows that follow each other and hold the same value, which is not empty, into one. The app
     * gives the cell `column.span(row)` as its `rowspan`, and renders none where that is 0. */
    span?: boolean;
};
export type Sort = {
    id: string;
    desc: boolean;
};
/** Everything the user can change. It is plain data: save `table.state`, and give it back as `defaultState`. */
export type TableState = {
    /** The columns sorted by, the most important first. */
    sort: Sort[];
    /** Filter values by column id. */
    filters: Record<string, Any>;
    search: string;
    /** The columns grouped by, outermost first. */
    group: string[];
    /** The ids of the open rows, or `true` for all of them. */
    expanded: string[] | true;
    selected: string[];
    /** From 1. */
    page: number;
    /** Rows on a page; undefined for no pages. */
    pageSize: number | undefined;
    /** Column ids in order; a column that isn't named comes after those that are. */
    order: string[];
    hidden: string[];
    pinned: {
        start?: string[];
        end?: string[];
    };
    widths: Record<string, number>;
    /** Rows kept at the top and the bottom whatever is sorted, filtered or paged. */
    pinnedRows: {
        top?: string[];
        bottom?: string[];
    };
};
type Stage = "sort" | "filter" | "group" | "page";
/** Written inline, each option may be a new function whenever the options are read; what it reads stays live. */
export type TableOptions = {
    rows: readonly Any[] | undefined;
    columns: readonly ColumnDef[];
    /** A row's id: selection, expansion and the row's element follow it. Default: `row.id`, or its position. */
    rowId?: (row: Any, position: number) => string | number;
    /** A row's children, for a tree. */
    subRows?: (row: Any) => readonly Any[] | undefined;
    /** State the app holds, with its `on…Change`. What is left out, the table holds. */
    state?: Partial<TableState>;
    defaultState?: Partial<TableState>;
    /** Whether a row can be selected. Default: every row. */
    canSelect?: (row: Any) => boolean;
    /** Whether more than one row can be selected. Default: true. */
    multiple?: boolean;
    /** Whether a row without children opens, to show details the app renders. Default: false. */
    canExpand?: (row: Any) => boolean;
    /** Whether a press with Shift sorts by one more column. Default: true. */
    multiSort?: boolean;
    /** Whether a third press takes the sort away. Default: true. */
    sortRemovable?: boolean;
    /** Finds rows for the search instead of the table's own words-in-any-column. */
    matches?: (row: Any, search: string) => boolean;
    /** Steps done elsewhere, usually on a server: `rows` is shown as it comes. `true`: all four. */
    manual?: boolean | Stage[];
    /** How many rows there are in all, when `rows` is one page of them. */
    rowCount?: number;
    /** What a page is a number of: the rows shown, or the top-level rows, each with all that is open under it. */
    pageBy?: "row" | "root";
    /** Where a column goes while the rows are grouped by it. Default: "first". */
    groupedColumns?: "first" | "stay" | "hide";
    onStateChange?: (state: TableState) => void;
} & {
    [K in keyof TableState as `on${Capitalize<K>}Change`]?: (value: TableState[K]) => void;
};
export type Side = "start" | "end";
/** A cell of the header: a column's own, or a heading over several. */
export type HeaderCell = {
    key: string;
    /** Undefined for a heading over several columns. */
    column: Column | undefined;
    /** The columns at its two sides: the same one, but for a heading. */
    first: Column;
    last: Column;
    header: Any;
    colspan: number;
    rowspan: number;
};
export type HeaderRow = {
    key: string;
    cells: HeaderCell[];
};
export type Selected = "all" | "some" | "none";
declare function createState(input: Accessor<TableOptions>, memo: Memo): {
    read: <K extends keyof TableState>(key: K) => TableState[K];
    set: <K extends keyof TableState>(key: K, next: TableState[K] | ((now: TableState[K]) => TableState[K])) => void;
    reset: (key?: keyof TableState) => void;
    whole: () => TableState;
    meet: (defs: Iterable<ColumnDef>) => void;
};
type Memo = <T>(compute: () => T, equals?: (a: T, b: T) => boolean) => Accessor<T>;
/** Makes a table. `options` stays live: new rows, columns or state reach whatever was computed from them. */
export declare function createTable(input: Accessor<TableOptions>): Table;
type Internals = {
    memo: Memo;
    state: ReturnType<typeof createState>;
    options: {
        subRows: Accessor<TableOptions["subRows"]>;
        canExpand: Accessor<TableOptions["canExpand"]>;
        canSelect: Accessor<TableOptions["canSelect"]>;
    };
    source: Accessor<{
        ids: string[];
        nodes: Nodes;
        live: readonly Any[];
        subRows: TableOptions["subRows"];
    }>;
    liveRow: (from: ReturnType<Internals["source"]>, number: number) => Any;
    defs: Accessor<Map<string, ColumnDef>>;
    values: (id: string) => readonly unknown[];
    facetRows: (id: string) => Uint32Array;
    groupColumns: Accessor<string[]>;
    isSelected: (id: string) => boolean;
    grouped: Accessor<{
        all: Group[];
    } | undefined>;
    places: Accessor<Uint32Array>;
    /** Where a row is on the page, from 0; -1 when it isn't. */
    placeOnPage: (id: string) => number;
    idAt: (number: number) => string;
    onPage: Accessor<Uint32Array>;
    /** The `Row` objects for a list of row numbers. Call it once for a list: it remembers the ones it made. */
    rowObjects: (list: Accessor<ArrayLike<number>>) => Accessor<Row[]>;
    /** The rows in the document: the table's, or its window's. */
    rendered: Accessor<Row[]>;
    /** Gives the choice of rows to a window. Call what it returns when the window goes. */
    setWindow: (rows: Accessor<Row[]>) => () => void;
    span: (column: string, row: string) => number;
    topLevel: Accessor<Uint32Array>;
    total: (rows: Uint32Array, id: string) => unknown;
    isOpen: (id: string) => boolean;
    toggleOpen: (id: string, on: boolean) => void;
    sortOptions: () => TableOptions;
    /** How many of the rows in a group, or under a row, are selected. */
    selectedIn: (number: number) => Selected;
    canSelect: (number: number) => boolean;
    select: (id: string, number: number, on: boolean, extend: boolean) => void;
    numberOf: (id: string, hint: number) => number;
    /** Whether createTableWindow chooses the rows. */
    readonly windowed: boolean;
    resizing: Accessor<{
        id: string;
        width: number;
    } | undefined>;
    setResizing: (next: {
        id: string;
        width: number;
    } | undefined) => void;
};
export type Table = {
    /** The rows to render: those of the page, or all of them without a `pageSize`. */
    readonly rows: Row[];
    readonly topRows: Row[];
    readonly bottomRows: Row[];
    /** The visible columns, in the order they are shown: pinned to the start, the rest, pinned to the end. */
    readonly columns: Column[];
    /** Every column, hidden ones too: for a list of columns to show and hide. */
    readonly allColumns: Column[];
    readonly headers: HeaderRow[];
    /** How many rows the body has over all pages, groups' rows included. */
    readonly count: number;
    /** How many of the data's rows pass the search and the filters. */
    readonly filteredCount: number;
    /** The current page, from 1, held inside the pages there are. */
    readonly page: number;
    readonly pageCount: number;
    /** The columns the rows are grouped by here: none when a server groups them. */
    readonly groupedBy: string[];
    /** Whether your rows can have something under them: a tree, or details. */
    readonly nested: boolean;
    /** The columns' widths added up, once every column has one. */
    readonly width: number | undefined;
    /** How many of the rows that pass the filters are selected, and of those on the page. */
    readonly selection: Selected;
    readonly pageSelection: Selected;
    /** Whether more than one row can be selected. */
    readonly multiple: boolean;
    /** For `aria-rowcount`: set while only the rows in view are rendered, which can't be counted. */
    readonly rowCount: number | undefined;
    /** The selected rows' data, in the order they were selected. Rows no longer in the data are left out. */
    readonly selectedRows: Any[];
    readonly state: TableState;
    set<K extends keyof TableState>(key: K, next: TableState[K] | ((now: TableState[K]) => TableState[K])): void;
    /** Puts a part of the state, or all of it, back to how the table started. */
    reset(key?: keyof TableState): void;
    column(id: string): Column;
    row(id: string): Row;
    /** Filters by a column. An empty value (`undefined`, `""`, `[]`) takes the filter away. */
    setFilter(id: string, value: unknown): void;
    selectAll(on: boolean, scope?: "all" | "page"): void;
    /** For this module's neighbours and classes, not for apps. */
    internals: Internals;
};
export declare class Column {
    #private;
    readonly id: string;
    readonly table: Table;
    constructor(table: Table, id: string);
    /** The definition the column was made from. */
    get def(): ColumnDef;
    get header(): Any;
    /** The column's value for a row; for a group's row, the group's value or the column summed up over it. */
    value(row: Row): Any;
    /** The value as text. */
    text(row: Row): string;
    /** For a column with `span`: how many rows the cell covers, or 0 where the cell above covers it. */
    span(row: Row): number;
    get canSort(): boolean;
    get sorted(): "asc" | "desc" | undefined;
    /** Its place among the columns sorted by, from 1; undefined when it is the only one or not sorted. */
    get sortPlace(): number | undefined;
    /** Sorts by this column alone, or, with `add`, by it after those already sorted by. */
    sortBy(direction: "asc" | "desc" | undefined, add?: boolean): void;
    /** What a press on the header does: one direction, the other, then none. */
    toggleSort(add?: boolean): void;
    get canFilter(): boolean;
    /** The column's filter value; undefined when it isn't filtered. */
    get filter(): Any;
    setFilter(value: unknown): void;
    /** Its values and how often each occurs, most frequent first, in the rows that every other filter lets through:
     * the choices for a filter. */
    get counts(): Map<Any, number>;
    /** Its smallest and largest value in those same rows. */
    get range(): {
        min: Any;
        max: Any;
    } | undefined;
    /** The column summed up (`aggregate`) over every row that passes the filters, at the top level of a tree: for a
     * footer. */
    get total(): Any;
    get canHide(): boolean;
    get visible(): boolean;
    toggle(on?: boolean): void;
    /** Moves the column by a number of places, among the columns pinned as it is. */
    move(by: number): void;
    get pinned(): Side | undefined;
    pin(side: Side | undefined): void;
    /** For a pinned column: how far from its edge it stays, in pixels. */
    get offset(): number | undefined;
    /** Whether it is the pinned column that the others scroll under: the one to draw a shadow on. */
    get pinnedEdge(): boolean;
    get canResize(): boolean;
    get resizing(): boolean;
    /** In pixels; undefined for a column that shares what the others leave. */
    get width(): number | undefined;
    get minWidth(): number;
    get maxWidth(): number;
    /** `undefined` puts the width back to the definition's. */
    setWidth(width: number | undefined): void;
    clampWidth(width: number): number;
    get grouped(): boolean;
    toggleGroup(on?: boolean): void;
}
export declare class Row {
    #private;
    readonly id: string;
    readonly table: Table;
    constructor(table: Table, id: string, number: number);
    /** The row's number in the data (./table-data.ts), a group's past the end of it, or -1 once it is gone. */
    get number(): number;
    /** Your row, as it is in the data: undefined for a group's row. */
    get data(): Any;
    /** For the row of a group: what it groups. */
    get group(): Group | undefined;
    /** How deep the row is under groups and parents, from 0. */
    get depth(): number;
    /** Its place among all the rows of the body, from 1. */
    get place(): number;
    /** For `aria-rowindex`, the header's rows counted too: set while only the rows in view are rendered. */
    get rowIndex(): number | undefined;
    /** A group is selected when all of its rows are, and so is a parent that can't be selected itself. */
    get selected(): boolean;
    /** Not selected itself, but some of what is under it is. */
    get someSelected(): boolean;
    get canSelect(): boolean;
    /** Selects the row and what is under it, or, with `extend`, every row from the last one toggled to this one. */
    toggleSelected(on?: boolean, extend?: boolean): void;
    get hasSubRows(): boolean;
    get canExpand(): boolean;
    get expanded(): boolean;
    toggleExpanded(on?: boolean): void;
    get pinned(): "top" | "bottom" | undefined;
    pin(side: "top" | "bottom" | undefined): void;
}
/** A filter value as an input shows it. */
export declare function filterText(value: unknown): string;
export {};
