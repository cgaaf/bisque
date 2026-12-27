// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ShortcutOptions = {
    /** Whether it runs while someone types in a field: `modifier` is only with Command, Control or Alt. */
    allowInInput?: boolean | "modifier";
    /** Whether it runs again while the keys are held. */
    repeat?: boolean;
    /** It runs only while focus is in this element, and before the page's own shortcuts. */
    within?: HTMLElement;
    /** What it belongs to: it rests while this isn't shown, and still runs in an open dialog that holds it. */
    owner?: HTMLElement;
    /** What it does, for a list of shortcuts. */
    description?: string;
};
/** Whether a key press is the shortcut: for an `onKeyDown` of your own. */
export declare const matchesShortcut: (event: KeyboardEvent, keys: string) => boolean;
/** The keys as this platform writes them: `⇧⌘K` or `Ctrl+Shift+K`. The first way, if there are several. */
export declare function shortcutText(keys: string): string;
/** The value of `aria-keyshortcuts`. */
export declare function shortcutAria(keys: string): string;
/** Runs `handler` for `keys` while the component is in the page. Undefined keys are no shortcut. */
export declare function createShortcutKeys(keys: Accessor<string | undefined>, handler: (event: KeyboardEvent) => void, options: Accessor<ShortcutOptions>): void;
/** The shortcuts in the page that say what they do, for a help screen. */
export declare const activeShortcuts: () => {
    keys: string;
    text: string;
    description: string;
}[];
