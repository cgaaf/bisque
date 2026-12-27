# A screen with hundreds of cells, rows or popups

What makes such a screen slow is how much of it exists, not what it looks like. In this order:

1. **Render what is in view.** A month, week or timetable whose cells hold any number of items: `createSchedule`
   ([schedule.md](../references/schedule.md)). Rows of a table: `createTableWindow` ([table.md](table.md)). Any other list:
   `createVirtualRows` in `bisque/primitives/virtual-rows.rx`. For a table whose rows are read page by page, pages.
2. **One popup for all of them**, not a `PopoverRoot` in each cell: `PopoverTriggerGroup` with `{...popoverGroupTrigger(id)}`
   on plain buttons, and `TooltipTriggerGroup` with `{...tooltipGroupTrigger(text)}`. The value goes to `onValueChange`; look
   up what the popup shows from it. The two can be on one button.
3. **Elements, not components, in what repeats.** `<div {...scheduleCell(cell)}>` and `<td {...tableCell(column)}>` exist for
   that. Each equation in a repeated component is work for every one of them.
4. **Switch looks with CSS.** Compact and expanded is a class on the body and `display: none`, not an `{if compact …}` in each
   item, which runs hundreds of them. Tell the schedule with `layout`, and it moves everything into place.
   A day that opens is the same: pass the items shown, and name the open days in `layout`.
5. **Don't build hidden views ahead of time.** One that renders what is in view is quick enough to build when it is opened;
   kept in the page it costs memory all along.

```rx
source picked := ""
source compact := false
event = events.find((each) => each.id == picked)
schedule = createSchedule({ rows: weeks, columns: weekdays, items: events, cellId: cellId, cellOf: cellOf, layout: compact ? "compact" : "expanded" })
```

With a schedule:

- `rows` and `items` are equations of their own. Made inside the options, they are new each time anything there changes.
- `gap` on the element with `scheduleItems`, never margins on items, and no block padding there or on `ScheduleBody`.
- Backgrounds and borders of cells and items on `::before` (`position: absolute; inset: 0`), if `layout` changes: that is what
  grows and shrinks on the way. `transition: 200ms ease` on `ScheduleBody` is the duration, none is no movement.
- Never put a schedule, row, cell or item in a `source` or a keyed equation.
- `schedule.scrollTo({ row, item })` works from anywhere: an `effect` that runs as the page opens, or right after the change
  that adds the item.
