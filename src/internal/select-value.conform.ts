// Generated from select-value.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/select-value.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createSelectValue"], (element: Accessor<HTMLSelectElement | undefined>, value: Accessor<string | undefined>, revision: Accessor<number>) => Accessor<string | undefined>>,
];
