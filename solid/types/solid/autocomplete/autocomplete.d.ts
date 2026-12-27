// Generated from src: change that.

import { type AutocompleteMode } from "../combobox/combobox.tsx";
import { type DivProps, type ButtonProps, type SpanProps, type InputProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type AutocompleteRootProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    mode?: AutocompleteMode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    filter?: (label: string, query: string) => boolean;
    autoHighlight?: boolean;
    loopFocus?: boolean;
    openOnInputClick?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    loading?: boolean;
    children?: JSX.Element;
};
export declare function AutocompleteRoot(props: AutocompleteRootProps): JSX.Element;
export declare function AutocompleteInput(props: InputProps): JSX.Element;
export declare function AutocompleteTrigger(props: ButtonProps): JSX.Element;
export declare function AutocompleteClear(props: {
    keepMounted?: boolean;
} & ButtonProps): JSX.Element;
export declare function AutocompleteValue(props: {
    placeholder?: string;
} & SpanProps): JSX.Element;
export declare function AutocompletePopup(props: {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps): JSX.Element;
export declare function AutocompleteList(props: DivProps): JSX.Element;
export declare function AutocompleteItem(props: {
    value: string;
    label?: string;
    disabled?: boolean;
} & DivProps): JSX.Element;
export declare function AutocompleteGroup(props: DivProps): JSX.Element;
export declare function AutocompleteGroupLabel(props: DivProps): JSX.Element;
export declare function AutocompleteEmpty(props: DivProps): JSX.Element;
export declare function AutocompleteStatus(props: DivProps): JSX.Element;
export declare function AutocompleteSeparator(props: DivProps): JSX.Element;
export declare function AutocompleteArrow(props: DivProps): JSX.Element;
