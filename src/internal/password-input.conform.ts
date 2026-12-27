// Generated from password-input.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/password-input.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createPasswordInput"], (input: Accessor<HTMLInputElement | undefined>, visible: Accessor<boolean>, onHide: () => void) => Accessor<boolean>>,
];
