// Generated from loading.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/loading.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createDebounced"], (text: Accessor<string>, delay: Accessor<number>) => Accessor<string>>,
  Conforms<Implementation["createInView"], (element: Accessor<HTMLElement | undefined>, enabled: Accessor<boolean>, onEnter: () => void) => void>,
];
