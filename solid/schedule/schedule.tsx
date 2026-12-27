// Generated from src/schedule/schedule.rx: change that.

// Schedule: a grid whose cells each hold any number of items, for a month of shifts, a week, or people by dates. Only
// what is in view is rendered, down to the items of a single cell, so its cost doesn't grow with how much there is.
//
// `createSchedule` of ../internal/schedule.js holds what is in view; the app writes the markup and loops over it:
//
//   <ScheduleRoot schedule={schedule}>
//     <ScheduleHeader>{for day in weekdays { <div role="columnheader">{day.label}</div> }}</ScheduleHeader>
//     <ScheduleBody schedule={schedule}>
//       {for row in schedule.rows {
//         <div {...scheduleRow(row)}>
//           {for cell in row.cells {
//             <div {...scheduleCell(cell)}>
//               <div {...scheduleItems(cell)}>
//                 {for item in cell.items { <button type="button" {...scheduleItem(item)}>{item.data.name}</button> }}
//               </div>
//             </div>
//           }}
//         </div>
//       }}
//     </ScheduleBody>
//   </ScheduleRoot>
//
// Rows, cells and items are plain elements with the attributes of a function, not components: there are hundreds, and a
// component around each is what makes such a screen slow. For the same reason give them one popup between them, not
// one each (Popover, "Many triggers").
//
// Never put a schedule, row, cell or item in a `source` or a keyed equation: both wrap it in a store, which breaks it.
import { action, createMemo, omit } from "solid-js";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import { type DivProps, type PartProps } from "../types.tsx";

// The types of the app's own rows, columns and items are `any`: `.rx` has no generics.
export type ScheduleInstance = import("../../src/internal/impl/schedule.ts").Schedule;

export type ScheduleRowInstance = import("../../src/internal/impl/schedule.ts").ScheduleRow;

export type ScheduleCellInstance = import("../../src/internal/impl/schedule.ts").ScheduleCell;

export type ScheduleItemInstance = import("../../src/internal/impl/schedule.ts").ScheduleItem;

export type ScheduleOptions = import("../../src/internal/impl/schedule.ts").ScheduleOptions;

export type ScheduleRootProps = {
  schedule: ScheduleInstance;
} & DivProps;

// The grid. Name it with `aria-label` or `aria-labelledby`. What scrolls it is the nearest element that scrolls, or
// the page.
export function ScheduleRoot(props: ScheduleRootProps) {
  const rest = omit(props, "schedule", "children");
  return (
    <div role="grid" aria-rowcount={props.schedule.rowCount + 1} {...rest}>
      {props.children}
    </div>
  );
}

// The first row, above the ScheduleBody: a `<div role="columnheader">` for each column.
export function ScheduleHeader(props: DivProps) {
  const rest = omit(props, "children");
  return (
    <div role="row" aria-rowindex={1} {...rest}>
      {props.children}
    </div>
  );
}

export type ScheduleBodyProps = {
  schedule: ScheduleInstance;
} & DivProps;

// What the rows are in: its own children, each with the attributes of `scheduleRow`. Its block padding is the room of
// the rows that are left out. Rows and items move to their places when `layout` changes for as long as its
// `transition-duration`, with its `transition-timing-function`; without one they are there at once.
export function ScheduleBody(props: ScheduleBodyProps) {
  const writeBody = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    schedule().ref(element);
  });
  const schedule = createMemo(() => props.schedule);
  const rest = omit(props, "schedule", "children");
  const setBody = createRef(writeBody);
  const merged = createMemo(() =>
    mergeProps({ role: "rowgroup", ref: setBody, style: schedule().room }, rest),
  );
  return <div {...merged()}>{props.children}</div>;
}

// A row's attributes.
export function scheduleRow(row: ScheduleRowInstance): PartProps {
  return { role: "row", "aria-rowindex": row.index + 2, "data-row": row.id };
}

// A cell's attributes. Its background and borders go on its `::before`, filling it (`position: absolute; inset: 0`), to
// change height smoothly with its row when `layout` changes.
export function scheduleCell(cell: ScheduleCellInstance): PartProps {
  return { role: "gridcell", "data-cell": cell.id };
}

// The attributes of the element in a cell that holds its items, and nothing else. Its block padding is the room of
// those that are left out; space between items is its `gap`.
export function scheduleItems(cell: ScheduleCellInstance): PartProps {
  return { "data-items": cell.id, style: cell.room };
}

// An item's attributes, for a button. All items are one stop for the Tab key; from there the arrow keys lead to the
// others, rendered or not, with Home, End, Page Up and Page Down. An item may be of any height. As a cell's, its
// background goes on its `::before` where `layout` changes.
export function scheduleItem(item: ScheduleItemInstance): PartProps {
  return { "data-item": item.id, tabindex: "-1" };
}
