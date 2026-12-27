// Generated from events.d.rx by scripts/gen-dts.mjs. Do not edit.
export type Event = { id: string; day: string; name: string; time: string };
export type Week = { id: string; days: string[] };
export declare function columns(): number[];
export declare function weeksOf(month: string): Week[];
export declare function cellId(week: Week, column: number): string;
export declare function cellOf(event: Event): string;
export declare function eventsOf(month: string, per: number): Event[];
export declare function addedEvents(count: number): Event[];
export declare function newEvents(count: number): Event[];
export declare function keyBy(field: string): (event: Event) => string;
export declare function firstOf(events: Event[], open: string): Event[];
