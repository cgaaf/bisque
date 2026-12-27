// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type InputProps, type KbdProps } from "../types.tsx";
export type CommandFilter = "fuzzy" | "contains" | "startsWith" | false | ((label: string, query: string) => boolean | number);
export type CommandContext = {
    root: HTMLElement | undefined;
    inputId: string;
    listId: string;
    query: string;
    count: number;
    page: string | undefined;
    loading: boolean;
    setInput: (element: HTMLInputElement) => void;
    setList: (element: HTMLElement) => void;
    search: (text: string) => void;
    keyDown: (event: KeyboardEvent) => void;
    run: (value: string) => void;
    choose: (value: string, page: string | undefined) => void;
    open: (page: string) => void;
    back: () => void;
};
export declare const command: import("solid-js").Context<Accessor<CommandContext>>;
export type CommandRootProps = {
    onAction?: (value: string) => void;
    query?: string;
    defaultQuery?: string;
    onQueryChange?: (query: string) => void;
    pages?: string[];
    defaultPages?: string[];
    onPagesChange?: (pages: string[]) => void;
    onHighlightChange?: (value: string | undefined) => void;
    filter?: CommandFilter;
    autoHighlight?: boolean;
    loopFocus?: boolean;
    loading?: boolean;
} & DivProps;
export declare function CommandRoot(props: CommandRootProps): import("@solidjs/web").JSX.Element;
export declare function CommandInput(props: InputProps): import("@solidjs/web").JSX.Element;
export declare function CommandList(props: DivProps): import("@solidjs/web").JSX.Element;
export type CommandPageProps = {
    value?: string;
} & DivProps;
export declare function CommandPage(props: CommandPageProps): import("@solidjs/web").JSX.Element;
export type CommandItemProps = {
    value: string;
    label?: string;
    keywords?: string[];
    page?: string;
    shortcut?: string;
    pending?: boolean;
    disabled?: boolean;
} & Omit<DivProps, "value" | "disabled">;
export type CommandItemContext = {
    shortcut: string | undefined;
};
export declare const commandItem: import("solid-js").Context<Accessor<CommandItemContext | undefined>>;
export declare function CommandItem(props: CommandItemProps): import("@solidjs/web").JSX.Element;
export declare function CommandShortcut(props: KbdProps): import("@solidjs/web").JSX.Element;
export type CommandGroupContext = {
    labelId: string;
};
export declare const commandGroup: import("solid-js").Context<Accessor<CommandGroupContext>>;
export declare function CommandGroup(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CommandGroupLabel(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CommandSeparator(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CommandEmpty(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function CommandStatus(props: DivProps): import("@solidjs/web").JSX.Element;
