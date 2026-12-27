// Generated from shortcut.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/shortcut.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["matchesShortcut"], (event: KeyboardEvent, keys: string) => boolean>,
  Conforms<Implementation["shortcutText"], (keys: string) => string>,
  Conforms<Implementation["shortcutAria"], (keys: string) => string>,
  Conforms<Implementation["createShortcutKeys"], (keys: Accessor<string | undefined>, handler: (event: KeyboardEvent) => void, options: Accessor<import("./impl/shortcut.ts").ShortcutOptions>) => void>,
  Conforms<Implementation["activeShortcuts"], () => { keys: string; text: string; description: string }[]>,
];
