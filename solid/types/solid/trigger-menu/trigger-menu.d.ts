// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type TextareaComponentProps } from "../textarea/textarea.tsx";
import { type InputComponentProps } from "../input/input.tsx";
import { type TokenInputProps } from "../token-input/token-input.tsx";
import { type ButtonProps, type DivProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TriggerMenuTrigger = {
    char: string;
    boundary?: "word" | "start" | "any";
    spaces?: boolean;
    maxLength?: number;
    type?: string;
    filter?: "fuzzy" | "contains" | "startsWith" | false | ((label: string, query: string) => boolean | number);
};
export type TriggerMenuMatch = {
    char: string;
    query: string;
};
export type TriggerMenuContext = {
    popover: PopoverState;
    open: boolean;
    shown: boolean;
    char: string;
    query: string;
    count: number;
    loading: boolean;
    mounted: boolean;
    listId: string;
    anchorName: string;
    x: number;
    y: number;
    height: number;
    setField: (element: HTMLElement) => void;
    setPopup: (element: HTMLElement) => void;
    setHasEmpty: (present: boolean) => void;
    keyDown: (event: KeyboardEvent) => void;
    choose: (value: string, label: string, insert: string | undefined) => void;
    start: (char: string) => void;
};
export declare const triggerMenu: import("solid-js").Context<Accessor<TriggerMenuContext>>;
export type TriggerMenuRootProps = {
    triggers: TriggerMenuTrigger[];
    onInsert?: (value: string, char: string) => void;
    onMatchChange?: (match: TriggerMenuMatch | undefined) => void;
    autoHighlight?: boolean;
    loopFocus?: boolean;
    loading?: boolean;
    children?: JSX.Element;
};
export declare function TriggerMenuRoot(props: TriggerMenuRootProps): JSX.Element;
export declare function triggerMenuField(c: Accessor<TriggerMenuContext>, combobox: boolean): Accessor<PartProps>;
export declare function TriggerMenuTextarea(props: TextareaComponentProps): JSX.Element;
export declare function TriggerMenuInput(props: InputComponentProps): JSX.Element;
export declare function TriggerMenuTokenInput(props: TokenInputProps): JSX.Element;
export type TriggerMenuPopupProps = DivProps & PlacementProps;
export declare function TriggerMenuPopup(props: TriggerMenuPopupProps): JSX.Element;
export type TriggerMenuListProps = {
    trigger?: string;
} & DivProps;
export declare function TriggerMenuList(props: TriggerMenuListProps): JSX.Element;
export type TriggerMenuItemProps = {
    value: string;
    label?: string;
    keywords?: string[];
    insert?: string;
    disabled?: boolean;
} & Omit<DivProps, "value" | "disabled">;
export declare function TriggerMenuItem(props: TriggerMenuItemProps): JSX.Element;
export type TriggerMenuGroupContext = {
    labelId: string;
};
export declare const triggerMenuGroup: import("solid-js").Context<Accessor<TriggerMenuGroupContext>>;
export declare function TriggerMenuGroup(props: DivProps): JSX.Element;
export declare function TriggerMenuGroupLabel(props: DivProps): JSX.Element;
export declare function TriggerMenuEmpty(props: DivProps): JSX.Element;
export declare function TriggerMenuStatus(props: DivProps): JSX.Element;
export type TriggerMenuButtonProps = {
    trigger: string;
} & ButtonProps;
export declare function TriggerMenuButton(props: TriggerMenuButtonProps): JSX.Element;
