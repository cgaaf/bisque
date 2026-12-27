# Waterfall

Spans of time on a shared axis, such as a trace, a page's requests or the steps of a build.

Source after `bisque copy`: `<copy>/waterfall/waterfall.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { createWaterfall, WaterfallRoot, WaterfallHeader, WaterfallColumnHeader, WaterfallAxis, WaterfallTick, WaterfallMark, WaterfallRow, WaterfallRowHeader, WaterfallToggle, WaterfallCell, WaterfallBar } from "./bisque/waterfall/waterfall.rx"

trace = createWaterfall(spans, { defaultExpanded: ["page"] })
rows key key = trace.rows

<WaterfallRoot waterfall={trace} aria-label="Requests">
  <WaterfallHeader>
    <WaterfallColumnHeader>Name</WaterfallColumnHeader>
    <WaterfallColumnHeader aria-label="Time">
      <WaterfallAxis>
        {for tick in trace.ticks { <WaterfallTick time={tick.time}>{tick.label}</WaterfallTick> }}
      </WaterfallAxis>
    </WaterfallColumnHeader>
  </WaterfallHeader>
  {for row in rows {
    <WaterfallRow row={row}>
      <WaterfallRowHeader><WaterfallToggle>›</WaterfallToggle>{row.label}</WaterfallRowHeader>
      <WaterfallBar />
    </WaterfallRow>
  }}
  <WaterfallMark time={345} />
</WaterfallRoot>
```

## WaterfallRoot

Renders `<div>`. The grid, with `role="treegrid"`: one Tab stop, the keyboard, and the waterfall its rows read. Name it with `aria-label`.

Props type: `WaterfallRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `waterfall` (required) | `Waterfall` |  | The waterfall, from `createWaterfall(spans, options)`. The options are `range`, `maxTicks`, `format`, `locale`, `getBarLabel`, and those of [createTree](../tree/). The waterfall has `rows`, `ticks`, `range` and `tree`. |

| Data attribute | Meaning |
| --- | --- |
| `data-multiple` | Present when more than one span can be selected. |

## WaterfallHeader

Renders `<div>`. The row of column headers.

Props type: `DivProps`

## WaterfallColumnHeader

Renders `<div>`. The header of a column.

Props type: `DivProps`

## WaterfallAxis

Renders `<div>`. Holds the ticks, in the header of the bars' column.

Props type: `DivProps`

## WaterfallTick

Renders `<span>`. One time on the axis, placed there. `hidden` when it is outside the range.

Props type: `WaterfallTickProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `time` (required) | `number` |  | When it is, in milliseconds, on the spans' clock. |

## WaterfallMark

Renders `<span>`. A moment across the rows. It is placed at its time in the positioned element around it, so give that the size of the bars' column. `hidden` when it is outside the range.

Props type: `WaterfallTickProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `time` (required) | `number` |  | When it is, in milliseconds, on the spans' clock. |

## WaterfallRow

Renders `<div>`. One span. It takes real focus: style the focused one with `:focus-visible`. A press selects it.

Props type: `WaterfallRowProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TreeRow` |  | The row, from `waterfall.rows`. `row.item` is your own span, with whatever else you put in it. |

| Data attribute | Meaning |
| --- | --- |
| `data-branch` | Present when the span has `children`. |
| `data-disabled` | Present when the span is disabled. |
| `data-expanded` | Present while they show. |
| `data-key` | The span's key. |
| `data-outside` | Present when none of the span is in the range. Hide its bar then, if bars have a least width. |
| `data-selected` | Present while the span is selected. |

| CSS variable | Meaning |
| --- | --- |
| `--waterfall-start` | Where its bar starts on the axis, in percent. |
| `--waterfall-size` | How wide its bar is, in percent. 0 outside the range. |
| `--tree-item-level` | How deep the span is, from 1. Indent its name by it. |

## WaterfallRowHeader

Renders `<div>`. The cell that names the span.

Props type: `DivProps`

## WaterfallToggle

Renders `<span>`. Opens and closes its span with a press, without selecting it. Render it in every row, so that names line up. It is hidden from the keyboard and screen readers, which have the row's own.

Props type: `SpanProps`

| Data attribute | Meaning |
| --- | --- |
| `data-branch` | Present when there is something to open or close. |
| `data-expanded` | Present while it is open. |

## WaterfallCell

Renders `<div>`. Any other column.

Props type: `DivProps`

## WaterfallBar

Renders `<div>`. The cell on the axis, named by the span's times. Draw the bar in its `::before`.

Props type: `DivProps`

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `createWaterfall(spans: WaterfallSpan[], options: WaterfallOptions)`: The state of a waterfall, for WaterfallRoot. `spans` is nested data: `{ key, label, start, duration, children }`.

```ts
type WaterfallOptions = {
  // The stretch of time the axis shows, in milliseconds. Default: from the earliest start to the latest end.
  range?: [start: number, end: number]
  // The most ticks there can be. They are at round times, so there may be fewer. Default: 6.
  maxTicks?: number
  // How a time reads, in milliseconds since the earliest start, or a duration. Default: "340 ms", "1.2 sec".
  format?: (milliseconds: number) => string
  // The locale of the default format. Default: the browser's.
  locale?: string
  // What screen readers hear for a bar. Default: "Starts at 120 ms, lasts 340 ms".
  getBarLabel?: (span: WaterfallSpan, start: string, duration: string) => string
} & TreeOptions
```
