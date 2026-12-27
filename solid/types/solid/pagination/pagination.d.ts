// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type NavProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type PaginationEntry = import("../../src/internal/impl/pagination.ts").PaginationEntry;
export type PaginationContext = {
    page: number;
    pageCount: number;
    items: PaginationEntry[];
    setPage: (page: number) => void;
};
export declare const pagination: import("solid-js").Context<Accessor<PaginationContext>>;
export type PaginationRootProps = {
    page?: number;
    defaultPage?: number;
    onPageChange?: (page: number) => void;
    count?: number;
    pageSize?: number;
    pageCount?: number;
    siblingCount?: number;
    boundaryCount?: number;
    children?: JSX.Element;
} & Omit<NavProps, "children">;
export declare function PaginationRoot(props: PaginationRootProps): JSX.Element;
export type PaginationItemOptions = {
    value: number;
    href?: string;
};
export declare function paginationItem(c: Accessor<PaginationContext>, o: Accessor<PaginationItemOptions>): Accessor<PartProps>;
export type PaginationItemProps = {
    value: number;
} & Omit<ButtonProps, "value">;
export declare function PaginationItem(props: PaginationItemProps): JSX.Element;
export declare function paginationEllipsis(): PartProps;
export type PaginationEllipsisProps = SpanProps;
export declare function PaginationEllipsis(props: PaginationEllipsisProps): JSX.Element;
export type PaginationStepOptions = {
    href?: string;
};
export declare function paginationPrevious(c: Accessor<PaginationContext>, o: Accessor<PaginationStepOptions>): Accessor<PartProps>;
export declare function paginationNext(c: Accessor<PaginationContext>, o: Accessor<PaginationStepOptions>): Accessor<PartProps>;
export type PaginationStepProps = ButtonProps;
export declare function PaginationPrevious(props: PaginationStepProps): JSX.Element;
export declare function PaginationNext(props: PaginationStepProps): JSX.Element;
