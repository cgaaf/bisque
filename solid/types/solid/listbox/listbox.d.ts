// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type SpanProps, type PartProps } from "../types.tsx";
export type ListboxOrientation = "vertical" | "horizontal";
export type ListboxContext = {
    multiple: boolean;
    selected: string[];
    isSelected: (value: string) => boolean;
    disabled: boolean;
    orientation: ListboxOrientation;
    press: (value: string, extend: boolean) => void;
};
export declare const listbox: import("solid-js").Context<Accessor<ListboxContext>>;
export type ListboxRootProps = {
    value?: string | string[] | null;
    defaultValue?: string | string[] | null;
    onValueChange?: (value: any) => void;
    multiple?: boolean;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    orientation?: ListboxOrientation;
    loopFocus?: boolean;
    selectionFollowsFocus?: boolean;
} & Omit<DivProps, "defaultValue">;
export declare function ListboxRoot(props: ListboxRootProps): import("@solidjs/web").JSX.Element;
export type ListboxItemContext = {
    selected: boolean;
    disabled: boolean;
};
export declare const listboxItemState: import("solid-js").Context<Accessor<ListboxItemContext>>;
export type ListboxItemProps = {
    value: string;
    label?: string;
    disabled?: boolean;
} & DivProps;
export declare function listboxItem(c: Accessor<ListboxContext>, value: Accessor<string>, label: Accessor<string | undefined>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function ListboxItem(props: ListboxItemProps): import("@solidjs/web").JSX.Element;
export declare function ListboxItemText(props: SpanProps): import("@solidjs/web").JSX.Element;
export declare function ListboxItemIndicator(props: {
    keepMounted?: boolean;
} & SpanProps): import("@solidjs/web").JSX.Element;
export type ListboxGroupContext = {
    labelId: string | undefined;
    setLabelId: (id: string | undefined) => void;
};
export declare const listboxGroup: import("solid-js").Context<Accessor<ListboxGroupContext>>;
export declare function ListboxGroup(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function ListboxGroupLabel(props: DivProps): import("@solidjs/web").JSX.Element;
