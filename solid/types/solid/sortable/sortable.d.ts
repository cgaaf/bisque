// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ListProps, type ListItemProps, type ButtonProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type SortableOrientation = "vertical" | "horizontal";
export type SortableDragDetails = import("../../src/internal/impl/sortable.ts").SortableDragDetails;
export type SortableMessages = import("../../src/internal/impl/sortable.ts").SortableMessages;
export type SortableMessageDetails = import("../../src/internal/impl/sortable.ts").SortableMessageDetails;
export type SortableDragState = import("../../src/internal/impl/sortable.ts").SortableDragState;
export type SortableLists = Record<string, string[]>;
export type SortableGroupContext = {
    present: boolean;
    lists: SortableLists;
    disabled: boolean;
    drag: SortableDragState;
    messages: SortableMessages;
    instructionsId: string;
    setElement: (element: HTMLElement) => void;
};
export declare const sortableGroupScope: import("solid-js").Context<Accessor<SortableGroupContext>>;
export type SortableContext = {
    value: string[];
    listId: string;
    orientation: SortableOrientation;
    disabled: boolean;
    drag: SortableDragState;
    messages: SortableMessages;
    instructionsId: string;
    setElement: (element: HTMLElement) => void;
};
export declare const sortable: import("solid-js").Context<Accessor<SortableContext>>;
export type SortableItemContext = {
    id: string;
    disabled: boolean;
    dragging: boolean;
    setHandle: (element: HTMLElement) => void;
};
export declare const sortableItemScope: import("solid-js").Context<Accessor<SortableItemContext>>;
export type SortableGroupProps = {
    value?: SortableLists;
    defaultValue?: SortableLists;
    onValueChange?: (value: SortableLists, details: SortableDragDetails) => void;
    disabled?: boolean;
    messages?: Partial<SortableMessages>;
    onSortStart?: (details: SortableDragDetails) => void;
    onSortMove?: (details: SortableDragDetails) => void;
    onSortEnd?: (details: SortableDragDetails) => void;
    onSortCancel?: (details: SortableDragDetails) => void;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue">;
export declare function sortableGroup(g: Accessor<SortableGroupContext>): Accessor<PartProps>;
export declare function SortableGroup(props: SortableGroupProps): JSX.Element;
export type SortableRootProps = {
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[], details: SortableDragDetails) => void;
    listId?: string;
    orientation?: SortableOrientation;
    disabled?: boolean;
    messages?: Partial<SortableMessages>;
    onSortStart?: (details: SortableDragDetails) => void;
    onSortMove?: (details: SortableDragDetails) => void;
    onSortEnd?: (details: SortableDragDetails) => void;
    onSortCancel?: (details: SortableDragDetails) => void;
    children?: JSX.Element;
} & Omit<ListProps, "children" | "defaultValue">;
export declare function sortableRoot(c: Accessor<SortableContext>): Accessor<PartProps>;
export declare function SortableRoot(props: SortableRootProps): JSX.Element;
export type SortableItemProps = {
    id: string;
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<ListItemProps, "children" | "id">;
export declare function sortableItem(c: Accessor<SortableContext>, id: Accessor<string>, disabled: Accessor<boolean>, handled: Accessor<boolean>): Accessor<PartProps>;
export declare function SortableItem(props: SortableItemProps): JSX.Element;
export declare function sortableHandle(c: Accessor<SortableContext>, item: Accessor<SortableItemContext>, setHandle: Accessor<((element: HTMLElement) => void)>): Accessor<PartProps>;
export declare function SortableHandle(props: ButtonProps): JSX.Element;
