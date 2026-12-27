// Generated from shifts.d.rx by scripts/gen-dts.mjs. Do not edit.
export type Shift = { id: string; day: string; name: string; time: string };
export type Week = { id: string; days: string[] };
export declare function columns(): number[];
export declare function weeksOf(month: string): Week[];
export declare function cellId(week: Week, column: number): string;
export declare function cellOf(shift: Shift): string;
export declare function shiftsOf(month: string, per: number): Shift[];
export declare function addedShifts(count: number): Shift[];
export declare function newShifts(count: number): Shift[];
export declare function keyBy(field: string): (shift: Shift) => string;
