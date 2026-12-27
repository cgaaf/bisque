// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ListItem, type PartProps } from "../types.tsx";
export type SelectionOptions = {
    multiple?: boolean;
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
};
export type Selection = {
    value: string[];
    multiple: boolean;
    has: (key: string) => boolean;
    select: (key: string) => void;
    toggle: (key: string) => void;
    extendTo: (key: string) => void;
    toggleAll: () => void;
    clear: () => void;
    press: (event: MouseEvent, key: string) => void;
    keyDown: (event: KeyboardEvent, key: string) => void;
    follow: (event: KeyboardEvent, key: string, from: string | undefined) => void;
};
export declare function createSelection(items: Accessor<ListItem[]>, options: Accessor<SelectionOptions>): Accessor<Selection>;
export declare function selectionItem(selection: Accessor<Selection>, item: Accessor<ListItem>): Accessor<PartProps>;
