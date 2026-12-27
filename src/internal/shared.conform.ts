// Generated from shared.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/shared.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createFields"], (whole: Accessor<any>) => Accessor<any>>,
  Conforms<Implementation["createKeyTest"], (keys: Accessor<string[]>) => (key: string) => boolean>,
];
