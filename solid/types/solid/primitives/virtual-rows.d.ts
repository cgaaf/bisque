// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ListItem, type PartProps } from "../types.tsx";
export type VirtualRowsOptions = {
    rowHeight: number;
    overscan?: number;
    keep?: number;
};
export type VirtualRow = {
    key: string;
    index: number;
    item: any;
};
export type VirtualRows = {
    rows: VirtualRow[];
    count: number;
    rowHeight: number;
    scrollTo: (index: number) => void;
    scroller: PartProps;
    content: PartProps;
};
export declare function createVirtualRows(items: Accessor<ListItem[]>, options: Accessor<VirtualRowsOptions>): Accessor<VirtualRows>;
export declare function virtualRow(virtual: Accessor<VirtualRows>, row: Accessor<VirtualRow>): Accessor<PartProps>;
