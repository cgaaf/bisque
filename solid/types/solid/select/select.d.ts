// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type SpanProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type SelectItemLabel = {
    value: string;
    label: string;
};
export type SelectOpenFocus = "container" | "first-item" | "last-item" | "current-item";
export type SelectContext = PopoverState & {
    multiple: boolean;
    selected: string[];
    isSelected: (value: string) => boolean;
    labelOf: (value: string) => string | undefined;
    disabled: boolean;
    readOnly: boolean;
    required: boolean;
    loading: boolean;
    openFocus: SelectOpenFocus;
    setOpenFocus: (focus: SelectOpenFocus) => void;
    openWith: (focus: SelectOpenFocus) => void;
    focusTrigger: () => void;
    choose: (value: string) => void;
    typeClosed: (key: string) => void;
    typeOpen: (key: string) => void;
    resetTypeahead: () => void;
    fieldFocus: () => void;
    fieldBlur: (next: Node | null) => void;
    registerLabel: (value: string, label: string) => void;
};
export declare const select: import("solid-js").Context<Accessor<SelectContext>>;
export type SelectRootProps = {
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (value: string | null) => void;
    multiple?: boolean;
    values?: string[];
    defaultValues?: string[];
    onValuesChange?: (values: string[]) => void;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    items?: SelectItemLabel[];
    loading?: boolean;
    children?: JSX.Element;
};
export declare function SelectRoot(props: SelectRootProps): JSX.Element;
export declare function selectTrigger(c: Accessor<SelectContext>): Accessor<PartProps>;
export declare function SelectTrigger(props: ButtonProps): JSX.Element;
export type SelectValueProps = {
    placeholder?: string;
} & SpanProps;
export declare function SelectValue(props: SelectValueProps): JSX.Element;
export declare function SelectIcon(props: SpanProps): JSX.Element;
export type SelectPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function selectPopup(c: Accessor<SelectContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function SelectPopup(props: SelectPopupProps): JSX.Element;
export type SelectItemContext = {
    selected: boolean;
    disabled: boolean;
    highlighted: boolean;
    setText: (element: HTMLElement) => void;
};
export declare const selectItemState: import("solid-js").Context<Accessor<SelectItemContext>>;
export type SelectItemProps = {
    value: string;
    label?: string;
    disabled?: boolean;
} & DivProps;
export declare function selectItem(c: Accessor<SelectContext>, value: Accessor<string>, label: Accessor<string | undefined>, disabled: Accessor<boolean>, highlighted: Accessor<boolean>, onHighlight: Accessor<((highlighted: boolean) => void)>): Accessor<PartProps>;
export declare function SelectItem(props: SelectItemProps): JSX.Element;
export declare function SelectItemText(props: SpanProps): JSX.Element;
export declare function SelectItemIndicator(props: {
    keepMounted?: boolean;
} & SpanProps): JSX.Element;
export type SelectGroupContext = {
    labelId: string | undefined;
    setLabelId: (id: string | undefined) => void;
};
export declare const selectGroup: import("solid-js").Context<Accessor<SelectGroupContext>>;
export declare function SelectGroup(props: DivProps): JSX.Element;
export declare function SelectGroupLabel(props: DivProps): JSX.Element;
export declare function SelectSeparator(props: DivProps): JSX.Element;
export declare function selectArrow(c: Accessor<SelectContext>): Accessor<PartProps>;
export declare function SelectArrow(props: DivProps): JSX.Element;
