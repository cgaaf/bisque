// Generated from src/primitives/shortcut.rx: change that.

// A keyboard shortcut for the page, or for one part of it, and its keys as text for the button that does the same.
// For a key that belongs to one element, an `onKeyDown` there with `matchesShortcut` is enough.
import { createMemo, type Accessor } from "solid-js";
import { createShortcutKeys, shortcutText, shortcutAria } from "../../src/internal/impl/shortcut.ts";

export type ShortcutOptions = {
  // Whether it runs while someone types in a field. `modifier`: only with Command, Control or Alt. Default: modifier.
  allowInInput?: boolean | "modifier";
  // Whether it runs again while the keys are held. Default: false.
  repeat?: boolean;
  // It runs only while focus is in this element, and before the page's own shortcuts.
  within?: HTMLElement;
  // What it belongs to, such as a panel: it rests while this isn't shown, and still runs in an open dialog that
  // holds it.
  owner?: HTMLElement;
  // What it does, for `activeShortcuts`.
  description?: string;
};

export type ShortcutHandler = (event: KeyboardEvent) => void;

export type Shortcut = {
  // The keys as this platform writes them, `⇧⌘K` or `Ctrl+Shift+K`: show it in a <kbd>.
  text: string;
  // For `aria-keyshortcuts` on the button that does the same.
  aria: string;
};

// `keys` is "mod+shift+k", where `mod` is Command on Apple's platforms and Control elsewhere. "mod+shift+z mod+y"
// is two ways to press one shortcut. Bind the call to a name, also when the result isn't used.
export function createShortcut(
  keys: Accessor<string | undefined>,
  handler: ShortcutHandler,
  options: Accessor<ShortcutOptions>,
): Accessor<Shortcut> {
  createShortcutKeys(keys, handler, options);
  return createMemo<Shortcut>(() => ({
    text: keys() === undefined ? "" : shortcutText(keys()!),
    aria: keys() === undefined ? "" : shortcutAria(keys()!),
  }));
}
