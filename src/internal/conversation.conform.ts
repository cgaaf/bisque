// Generated from conversation.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/conversation.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createConversation"], (viewport: Accessor<HTMLElement | undefined>) => [Accessor<string | undefined>, Accessor<boolean>, () => void]>,
];
