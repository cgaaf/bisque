// Generated from preference.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/preference.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["storedValue"], (key: Accessor<string>) => Accessor<string | undefined>>,
  Conforms<Implementation["storeValue"], (key: string, value: string) => void>,
  Conforms<Implementation["setPageAttribute"], (attribute: string | undefined, value: string) => void>,
];
