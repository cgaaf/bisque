// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ShortcutOptions = {
    allowInInput?: boolean | "modifier";
    repeat?: boolean;
    within?: HTMLElement;
    owner?: HTMLElement;
    description?: string;
};
export type ShortcutHandler = (event: KeyboardEvent) => void;
export type Shortcut = {
    text: string;
    aria: string;
};
export declare function createShortcut(keys: Accessor<string | undefined>, handler: ShortcutHandler, options: Accessor<ShortcutOptions>): Accessor<Shortcut>;
