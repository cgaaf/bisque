// Generated from src: change that.

/** One thing to render: a page button, or an ellipsis standing for the pages it hides. */
export type PaginationEntry = {
    type: "page";
    value: number;
    key: string;
} | {
    type: "ellipsis";
    key: "ellipsis-start" | "ellipsis-end";
};
export type PaginationOptions = {
    /** The number of items being paged through. Ignored when `pageCount` is given. */
    count?: number;
    /** Items per page, with `count`. Default: 10. */
    pageSize?: number;
    /** The number of pages, when it is known directly. */
    pageCount?: number;
    /** The current page, from 1. Clamped to the pages there are. */
    page: number;
    /** Pages shown on each side of the current one. Default: 1. */
    siblingCount?: number;
    /** Pages always shown at each end. Default: 1. */
    boundaryCount?: number;
};
export type Pagination = {
    /** The current page clamped to [1, pageCount]; 1 when there are no pages. */
    page: number;
    /** The number of pages, 0 or more. */
    pageCount: number;
    items: PaginationEntry[];
};
/**
 * The entries to render for `options`. Once there are more pages than fit, the list always has
 * `2 * boundaryCount + 2 * siblingCount + 3` entries whatever the page, so the control keeps its width as the page
 * changes; with fewer pages it lists them all. An ellipsis never stands for a single page: that page is shown.
 * Every entry has a `key` that names it across pages (`page-3`, `ellipsis-start`), for a keyed loop.
 */
export declare function paginate(options: PaginationOptions): Pagination;
