// Generated from prompt-input.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/prompt-input.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createSending"], () => [Accessor<boolean>, (send: (text: string) => unknown, text: string, onError: (error: unknown, here: boolean) => void) => void]>,
  Conforms<Implementation["createTouchScreen"], () => Accessor<boolean>>,
];
