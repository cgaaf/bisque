// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ListItem, type PartProps } from "../types.tsx";
export type ListMove = (event: KeyboardEvent, items: ListItem[], index: number, list: HTMLElement | undefined) => number | undefined;
export type ListFocusOptions = {
    defaultActive?: string;
    loopFocus?: boolean;
    move?: ListMove;
    successors?: (key: string) => string[];
    onMove?: (event: KeyboardEvent, key: string, from: string | undefined) => void;
};
export type ListFocus = {
    active: string | undefined;
    isActive: (key: string) => boolean;
    index: number;
    setActive: (key: string) => void;
    list: PartProps;
};
export declare function createListFocus(items: Accessor<ListItem[]>, options: Accessor<ListFocusOptions>): Accessor<ListFocus>;
export declare function listFocusItem(focus: Accessor<ListFocus>, item: Accessor<ListItem>): Accessor<PartProps>;
