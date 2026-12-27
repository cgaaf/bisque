// Generated from shifts.d.rx by scripts/gen-dts.mjs. Do not edit.
export type Shift = { id: string; day: string; person: string; site: string; time: string; kind: string };
export type Person = { id: string; name: string };
export type Slot = { id: string; day: number };
export type RosterShift = { id: string; cell: string; kind: string; time: string };
export declare function makeShifts(weeks: import("../../../src/internal/impl/date.ts").CalendarWeek[]): Shift[];
export declare function dayOf(shift: Shift): string;
export declare function dayKey(week: import("../../../src/internal/impl/date.ts").CalendarWeek, weekday: import("../../../src/internal/impl/date.ts").WeekdayName): string;
export declare function makePeople(): Person[];
export declare function makeDates(): Slot[];
export declare function makeRoster(): RosterShift[];
export declare function cellOf(shift: RosterShift): string;
export declare function cellId(person: Person, date: Slot): string;
