// Generated from trigger-menu.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/trigger-menu.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createTriggerMatch"], (field: Accessor<HTMLElement | undefined>, triggers: Accessor<import("./impl/trigger-match.ts").Trigger[]>, onChange: (match: { char: string; query: string } | undefined) => void) => [Accessor<import("./impl/trigger-menu.ts").TriggerMatch>, import("./impl/trigger-menu.ts").TriggerMenuActions]>,
  Conforms<Implementation["spaceAfter"], (field: HTMLElement) => string>,
];
