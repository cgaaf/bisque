// Generated from events.d.rx by scripts/gen-dts.mjs. Do not edit.
export type Event = { id: string; day: string; title: string; place: string; time: string; kind: string };
export type Room = { id: string; name: string };
export type Slot = { id: string; day: number };
export type Booking = { id: string; cell: string; kind: string; time: string };
export declare function makeEvents(weeks: import("../../../src/internal/impl/date.ts").CalendarWeek[]): Event[];
export declare function dayOf(event: Event): string;
export declare function dayKey(week: import("../../../src/internal/impl/date.ts").CalendarWeek, weekday: import("../../../src/internal/impl/date.ts").WeekdayName): string;
export declare function makeRooms(): Room[];
export declare function makeDates(): Slot[];
export declare function makeBookings(): Booking[];
export declare function cellOf(booking: Booking): string;
export declare function cellId(room: Room, date: Slot): string;
