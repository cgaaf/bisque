// Generated from table.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/table.ts") & typeof import("./impl/table-view.ts") & typeof import("./impl/table-cells.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createTable"], (options: Accessor<import("./impl/table.ts").TableOptions>) => import("./impl/table.ts").Table>,
  Conforms<Implementation["createTableWindow"], (table: Accessor<import("./impl/table.ts").Table>, options: Accessor<import("./impl/table-view.ts").TableWindowOptions>) => import("./impl/table-view.ts").TableWindow>,
  Conforms<Implementation["dragColumn"], (column: import("./impl/table.ts").Column, event: PointerEvent) => void>,
  Conforms<Implementation["resizeKey"], (column: import("./impl/table.ts").Column, event: KeyboardEvent) => void>,
  Conforms<Implementation["fitColumn"], (column: import("./impl/table.ts").Column, from: Element) => void>,
  Conforms<Implementation["columnWidth"], (column: import("./impl/table.ts").Column, from: Element) => number>,
  Conforms<Implementation["createCheckbox"], (state: Accessor<import("./impl/table-view.ts").CheckboxState>) => { ref: (box: HTMLInputElement) => void; settle: () => void }>,
  Conforms<Implementation["filterText"], (value: unknown) => string>,
  Conforms<Implementation["createTableCells"], (table: Accessor<import("./impl/table.ts").Table>, options: Accessor<import("./impl/table-cells.ts").TableCellsOptions>) => import("./impl/table-cells.ts").TableCells>,
];
