// Generated from shown-value.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/shown-value.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createShownValue"], (input: Accessor<HTMLInputElement | undefined>, text: Accessor<string>, revision: Accessor<number>) => void>,
  Conforms<Implementation["showValue"], (input: HTMLInputElement | undefined, text: string) => void>,
];
