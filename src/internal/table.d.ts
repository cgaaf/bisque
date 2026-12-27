// Generated from table.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function createTable(options: import("./impl/table.ts").TableOptions): import("./impl/table.ts").Table;
export declare function createTableWindow(table: import("./impl/table.ts").Table, options: import("./impl/table-view.ts").TableWindowOptions): import("./impl/table-view.ts").TableWindow;
export declare function dragColumn(column: import("./impl/table.ts").Column, event: PointerEvent): void;
export declare function resizeKey(column: import("./impl/table.ts").Column, event: KeyboardEvent): void;
export declare function fitColumn(column: import("./impl/table.ts").Column, from: Element): void;
export declare function columnWidth(column: import("./impl/table.ts").Column, from: Element): number;
export declare function createCheckbox(state: import("./impl/table-view.ts").CheckboxState): { ref: (box: HTMLInputElement) => void; settle: () => void };
export declare function filterText(value: unknown): string;
export declare function createTableCells(table: import("./impl/table.ts").Table, options: import("./impl/table-cells.ts").TableCellsOptions): import("./impl/table-cells.ts").TableCells;
