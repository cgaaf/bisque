// Generated from option-list.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/option-list.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createOptionList"], (field: Accessor<HTMLElement | undefined>, list: Accessor<HTMLElement | undefined>, query: Accessor<string>, options: Accessor<import("./impl/option-list.ts").OptionListOptions>, onHighlight: (value: string | undefined) => void) => [Accessor<number>, import("./impl/option-list.ts").OptionListKeys]>,
];
