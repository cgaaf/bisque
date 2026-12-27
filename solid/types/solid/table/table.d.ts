// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type InputProps, type SpanProps, type TableProps, type TableSectionProps, type TableHeaderCellProps, type TableRowProps, type PartProps } from "../types.tsx";
export type TableInstance = import("../../src/internal/impl/table.ts").Table;
export type TableColumnInstance = import("../../src/internal/impl/table.ts").Column;
export type TableRowInstance = import("../../src/internal/impl/table.ts").Row;
export type TableHeaderCell = import("../../src/internal/impl/table.ts").HeaderCell;
export type TableColumnDef = import("../../src/internal/impl/table.ts").ColumnDef;
export type TableState = import("../../src/internal/impl/table.ts").TableState;
export type TableOptions = import("../../src/internal/impl/table.ts").TableOptions;
export type TableWindowInstance = import("../../src/internal/impl/table-view.ts").TableWindow;
export type TableCellsInstance = import("../../src/internal/impl/table-cells.ts").TableCells;
export type TableRootProps = {
    table: TableInstance;
} & TableProps;
export declare function TableRoot(props: TableRootProps): import("@solidjs/web").JSX.Element;
export type TableColumnGroupProps = {
    table: TableInstance;
};
export declare function TableColumnGroup(props: TableColumnGroupProps): import("@solidjs/web").JSX.Element;
export declare function tableCell(column: TableColumnInstance): PartProps;
export declare function tableGrid(cells: TableCellsInstance): PartProps;
export declare function tableGridCell(cells: TableCellsInstance, row: TableRowInstance, column: TableColumnInstance): PartProps;
export type TableHeaderProps = {
    cell: TableHeaderCell;
} & TableHeaderCellProps;
export declare function TableHeader(props: TableHeaderProps): import("@solidjs/web").JSX.Element;
export type TableSortTriggerOptions = {
    column: TableColumnInstance;
};
export declare function tableSortTrigger(o: Accessor<TableSortTriggerOptions>): Accessor<PartProps>;
export type TableSortTriggerProps = {
    column: TableColumnInstance;
} & ButtonProps;
export declare function TableSortTrigger(props: TableSortTriggerProps): import("@solidjs/web").JSX.Element;
export type TableColumnResizerOptions = {
    column: TableColumnInstance;
};
export declare function tableColumnResizer(o: Accessor<TableColumnResizerOptions>): Accessor<PartProps>;
export type TableColumnResizerProps = {
    column: TableColumnInstance;
} & SpanProps;
export declare function TableColumnResizer(props: TableColumnResizerProps): import("@solidjs/web").JSX.Element;
export type TableBodyProps = {
    window: TableWindowInstance;
} & TableSectionProps;
export declare function TableBody(props: TableBodyProps): import("@solidjs/web").JSX.Element;
export declare function tableRow(row: TableRowInstance): PartProps;
export type TableRowComponentProps = {
    row: TableRowInstance;
} & TableRowProps;
export declare function TableRow(props: TableRowComponentProps): import("@solidjs/web").JSX.Element;
export type TableSelectRowProps = {
    row: TableRowInstance;
} & Omit<InputProps, "checked" | "value" | "type">;
export declare function TableSelectRow(props: TableSelectRowProps): import("@solidjs/web").JSX.Element;
export type TableSelectAllProps = {
    table: TableInstance;
    scope?: "all" | "page";
} & Omit<InputProps, "checked" | "value" | "type">;
export declare function TableSelectAll(props: TableSelectAllProps): import("@solidjs/web").JSX.Element;
export type TableExpandTriggerOptions = {
    row: TableRowInstance;
};
export declare function tableExpandTrigger(o: Accessor<TableExpandTriggerOptions>): Accessor<PartProps>;
export type TableExpandTriggerProps = {
    row: TableRowInstance;
} & ButtonProps;
export declare function TableExpandTrigger(props: TableExpandTriggerProps): import("@solidjs/web").JSX.Element;
export type TableColumnFilterProps = {
    column: TableColumnInstance;
} & Omit<InputProps, "value">;
export declare function TableColumnFilter(props: TableColumnFilterProps): import("@solidjs/web").JSX.Element;
export type TableSearchProps = {
    table: TableInstance;
} & Omit<InputProps, "value">;
export declare function TableSearch(props: TableSearchProps): import("@solidjs/web").JSX.Element;
export type TableColumnToggleProps = {
    column: TableColumnInstance;
} & Omit<InputProps, "checked" | "value" | "type">;
export declare function TableColumnToggle(props: TableColumnToggleProps): import("@solidjs/web").JSX.Element;
