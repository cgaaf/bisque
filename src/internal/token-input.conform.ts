// Generated from token-input.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/token-input.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createTokenInput"], (element: Accessor<HTMLElement | undefined>, value: Accessor<string>, onChange: (value: string) => void) => void>,
  Conforms<Implementation["insertToken"], (element: HTMLElement, token: import("./impl/token-text.ts").Token) => void>,
  Conforms<Implementation["formatToken"], (token: import("./impl/token-text.ts").Token) => string>,
  Conforms<Implementation["formatTokens"], (content: (string | import("./impl/token-text.ts").Token)[]) => string>,
  Conforms<Implementation["parseTokens"], (text: string) => (string | import("./impl/token-text.ts").Token)[]>,
];
