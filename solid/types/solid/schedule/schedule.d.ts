// Generated from src: change that.

import { type DivProps, type PartProps } from "../types.tsx";
export type ScheduleInstance = import("../../src/internal/impl/schedule.ts").Schedule;
export type ScheduleRowInstance = import("../../src/internal/impl/schedule.ts").ScheduleRow;
export type ScheduleCellInstance = import("../../src/internal/impl/schedule.ts").ScheduleCell;
export type ScheduleItemInstance = import("../../src/internal/impl/schedule.ts").ScheduleItem;
export type ScheduleOptions = import("../../src/internal/impl/schedule.ts").ScheduleOptions;
export type ScheduleRootProps = {
    schedule: ScheduleInstance;
} & DivProps;
export declare function ScheduleRoot(props: ScheduleRootProps): import("@solidjs/web").JSX.Element;
export declare function ScheduleHeader(props: DivProps): import("@solidjs/web").JSX.Element;
export type ScheduleBodyProps = {
    schedule: ScheduleInstance;
} & DivProps;
export declare function ScheduleBody(props: ScheduleBodyProps): import("@solidjs/web").JSX.Element;
export declare function scheduleRow(row: ScheduleRowInstance): PartProps;
export declare function scheduleCell(cell: ScheduleCellInstance): PartProps;
export declare function scheduleItems(cell: ScheduleCellInstance): PartProps;
export declare function scheduleItem(item: ScheduleItemInstance): PartProps;
