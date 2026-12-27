# Schedule

A grid whose cells each hold any number of items, such as a month of events. Only what is in view is rendered.

Source after `bisque copy`: `<copy>/schedule/schedule.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { createSchedule, monthGrid, weekdayNames } from "./bisque/functions.js"
import { ScheduleRoot, ScheduleHeader, ScheduleBody, scheduleRow, scheduleCell, scheduleItems, scheduleItem } from "./bisque/schedule/schedule.rx"

weeks = monthGrid(month, { locale: "en-US" })
weekdays = weekdayNames("en-US", "short", 7)
schedule = createSchedule({ rows: weeks, columns: weekdays, items: events, cellId: dayOfWeek, cellOf: dayOfEvent })

<ScheduleRoot schedule={schedule} aria-label="Events">
  <ScheduleHeader>
    {for day in schedule.columns { <div role="columnheader">{day.label}</div> }}
  </ScheduleHeader>
  <ScheduleBody schedule={schedule}>
    {for row in schedule.rows {
      <div {...scheduleRow(row)}>
        {for cell in row.cells {
          <div {...scheduleCell(cell)}>
            <div {...scheduleItems(cell)}>
              {for item in cell.items {
                <button type="button" {...scheduleItem(item)}>{item.data.name}</button>
              }}
            </div>
          </div>
        }}
      </div>
    }}
  </ScheduleBody>
</ScheduleRoot>
```

## ScheduleRoot

Renders `<div>`. The grid, with `role="grid"` and the number of all rows. Name it with `aria-label`. It is scrolled by the nearest element that scrolls, or by the page.

Props type: `ScheduleRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `schedule` (required) | `ScheduleInstance` |  | The schedule, from `createSchedule(options)`. The options are `rows`, `columns`, `items`, `cellId(row, column)`, `cellOf(item)`, `rowId`, `itemId` and `layout`. The schedule has `rows`, `columns`, `rowCount` and `scrollTo({ row, item })`. |

## ScheduleHeader

Renders `<div>`. The row above the others. Put a `<div role="columnheader">` in it for each column.

Props type: `DivProps`

## ScheduleBody

Renders `<div>`. Holds the rows, as its own children: for each of `schedule.rows` an element with `{...scheduleRow(row)}`. Its block padding is the room of the rows left out. When `layout` changes, rows and items move for its `transition-duration`, with its `transition-timing-function`.

Props type: `ScheduleBodyProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `schedule` (required) | `ScheduleInstance` |  | The schedule. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `scheduleRow(row: ScheduleRowInstance)`: A row's attributes.
- `scheduleCell(cell: ScheduleCellInstance)`: A cell's attributes. Its background and borders go on its `::before`, filling it (`position: absolute; inset: 0`), to change height smoothly with its row when `layout` changes.
- `scheduleItems(cell: ScheduleCellInstance)`: The attributes of the element in a cell that holds its items, and nothing else. Its block padding is the room of those that are left out; space between items is its `gap`.
- `scheduleItem(item: ScheduleItemInstance)`: An item's attributes, for a button. All items are one stop for the Tab key; from there the arrow keys lead to the others, rendered or not, with Home, End, Page Up and Page Down. An item may be of any height. As a cell's, its background goes on its `::before` where `layout` changes.

## Functions

From `<copy>/functions.js`:

```ts
// A grid whose cells hold any number of items, such as a month of events: what of it is in view, for
// `<ScheduleRoot schedule={schedule}>`.
createSchedule(options: ScheduleOptions): Schedule

type ScheduleOptions = {
  /** What each row stands for: a week, a person. Its key is `rowId`, or else its `id` or `key`. */
  rows: readonly any[];
  /** What each column stands for: a weekday, a date. */
  columns: readonly any[];
  /** Everything there is to show, in the order it has within a cell. Its key is `itemId`, or else its `id` or `key`. */
  items: readonly any[];
  /** The key of the cell where a row and a column meet, such as a date. No two cells may have the same. */
  cellId: (row: any, column: any) => string;
  /** The key of the cell an item is in, or of each, when it is in several. */
  cellOf: (item: any) => string | readonly string[];
  rowId?: (row: any) => string;
  itemId?: (item: any) => string;
  /** A name for how items are drawn now, such as "compact". Items have other heights in another layout, and move to
   * their new places when it changes. */
  layout?: string;
};

type Schedule = {
  /** The rows to render: those in view and a few around them. */
  readonly rows: ScheduleRow[];
  /** The columns, as given. */
  readonly columns: readonly any[];
  /** How many rows there are, rendered or not. */
  readonly rowCount: number;
  /** The style that keeps the room of the rows left out before and after them. */
  readonly room: Room & { "transition-property": string };
  /** For the element the rows are in. */
  ref: (body: HTMLElement) => void;
  /** Scrolls just far enough to show an item, or the top of a row. */
  scrollTo: (to: { row: string; item?: string }) => void;
};

type ScheduleRow = {
  readonly id: string;
  /** Its place among all rows, from 0. */
  readonly index: number;
  /** The app's own row. */
  readonly data: any;
  readonly cells: ScheduleCell[];
};

type ScheduleCell = {
  readonly id: string;
  /** Its column's place, from 0, and the app's own column. */
  readonly index: number;
  readonly column: any;
  readonly row: ScheduleRow;
  /** How many items it holds, and those to render. */
  readonly count: number;
  readonly items: ScheduleItem[];
  /** The style that keeps the room of the items left out before and after them. */
  readonly room: Room;
};

type ScheduleItem = {
  readonly id: string;
  /** The app's own item. */
  readonly data: any;
  readonly cell: ScheduleCell;
};

type Room = { "padding-block": string };
```
