// Generated from shortcut.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function matchesShortcut(event: KeyboardEvent, keys: string): boolean;
export declare function shortcutText(keys: string): string;
export declare function shortcutAria(keys: string): string;
export declare function createShortcutKeys(keys: string | undefined, handler: (event: KeyboardEvent) => void, options: import("./impl/shortcut.ts").ShortcutOptions): void;
export declare function activeShortcuts(): { keys: string; text: string; description: string }[];
