# Chart

Lines, areas and columns from plain numbers, readable with a pointer, the keyboard and a screen reader.

Source after `bisque copy`: `<copy>/chart/chart.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { ChartRoot, ChartPlot, ChartGrid, ChartYAxis, ChartXAxis, ChartArea, ChartLine, ChartDot, ChartColumns, ChartCursor, ChartTooltip, ChartSlider, ChartTable, chart } from "./bisque/chart/chart.rx"

<ChartRoot aria-label="Visits" labels={["May", "June"]} series={[{ key: "visits", label: "Visits", values: [12, 30], color: "teal" }]}>
  <ChartPlot>                      // give it a height
    <ChartGrid />
    <ChartYAxis />
    <ChartCursor />
    <ChartArea series="visits" />
    <ChartLine series="visits" />
    <ChartDot series="visits" />
    <ChartColumns />               // instead of a line, or with one
    <ChartTooltip>…</ChartTooltip> // your own component that reads the `chart` context
    <ChartSlider />                // the keyboard and screen readers
  </ChartPlot>
  <ChartXAxis />
  <ChartTable />
</ChartRoot>
```

## ChartRoot

Renders `<div>`. Holds the chart's data and which label is being read. A `<div role="group">`: name it with `aria-label` or `aria-labelledby`. It runs from left to right in every language.

Props type: `ChartRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` (required) | `string[]` |  | What is along the bottom, such as months. |
| `series` (required) | `ChartSeries[]` |  | The values, `{ key, label, values, color }` for each series. `values` has one number for each label, and `null` where there is none. |
| `min` | `number` | `0` | Where the axis starts, for values that are never near 0. It is moved for a value below it. |
| `max` | `number` | `a round number` | Where the axis ends. It is moved for a value above it. |
| `tickCount` | `number` | `4` | About how many steps the axis has. |
| `stacked` | `boolean` | `false` | The columns of a label are on top of each other, not side by side. |
| `format` | `Intl.NumberFormatOptions` | `as the locale does` | How numbers are written, as the options of `Intl.NumberFormat`. |
| `locale` | `string \| string[]` | `the browser's` | The language numbers are written in. |

## ChartPlot

Renders `<div>`. The box the marks are drawn in. Give it a height. A pointer over it reads the label it is at; on a touch screen, so does a finger that moves sideways.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-reading` | Present while a label is being read. |

## ChartGrid

Renders `<div>`. A line across the plot for each step of the axis: an element of no height for each, so give it a border.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-zero` | On the line at 0. |

## ChartYAxis

Renders `<div>`. The numbers of the axis, each a `<span>` whose bottom is at its step: `translate: 0 50%` centers it there. Put it in the plot, beside it with a negative inset.

## ChartXAxis

Renders `<div>`. The labels along the bottom, each a `<span>` as wide as its share of the plot. The one that is being read has `data-active`.

Props type: `ChartXAxisProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `every` | `number` | `1` | Shows every so many labels, where they don't all fit. The last is always shown. |

| Data attribute | Meaning |
| --- | --- |
| `data-active` | On the label that is being read. |

## ChartLine

Renders `<svg>`. A series as a line. Style its `stroke`. A missing value is a gap.

Props type: `ChartMarkProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `series` (required) | `string` |  | The key of the series it draws. |

| Data attribute | Meaning |
| --- | --- |
| `data-series` | The key of the series. |

| CSS variable | Meaning |
| --- | --- |
| `--chart-color` | The color of the series, where it has one. |

## ChartArea

Renders `<svg>`. The area between a series and 0. Style its `fill`, and put it before the line.

Props type: `ChartMarkProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `series` (required) | `string` |  | The key of the series it draws. |

| Data attribute | Meaning |
| --- | --- |
| `data-series` | The key of the series. |

| CSS variable | Meaning |
| --- | --- |
| `--chart-color` | The color of the series, where it has one. |

## ChartDot

Renders `<div>`. A dot on a series' line, at the label that is being read, or at the last value while none is.

Props type: `ChartMarkProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `series` (required) | `string` |  | The key of the series it is on. |

| Data attribute | Meaning |
| --- | --- |
| `data-series` | The key of the series. |

| CSS variable | Meaning |
| --- | --- |
| `--chart-color` | The color of the series, where it has one. |

## ChartColumns

Renders `<div>`. A column for each label, with a `<span>` for each series in it. Pad the column for the room between two labels, with a length (a percentage is of the plot); its `column-gap` parts bars that are side by side, and its `grid-auto-columns` limits how wide they are.

Props type: `ChartColumnsProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `series` | `string[]` | `all of them` | The keys of the series it draws. |

| Data attribute | Meaning |
| --- | --- |
| `data-negative` | On a bar below 0. |
| `data-outer` | On a bar whose end is the end of its stack. Without `stacked`, on every bar. |
| `data-series` | On a bar: the key of its series. |

| CSS variable | Meaning |
| --- | --- |
| `--chart-color` | On a bar: the color of its series, where it has one. |

## ChartCursor

Renders `<div>`. Marks the label that is being read: as wide as the label's share of the plot and as tall as the plot. Draw a line in the middle of it, or fill it behind columns. Not rendered while nothing is read.

Props type: `DivProps`

## ChartTooltip

Renders `<div>`. Beside the label that is being read, on the side with more room. Its children say what the values are: take them from the `chart` context's `reading`. Not rendered while nothing is read.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-side` | `left` or `right` of the label. |

## ChartSlider

Renders `<input>`. Reads the chart from the keyboard and to a screen reader: a native range input over the labels, transparent over the plot. Draw its focus ring on the plot, with `:has(:focus-visible)`.

Props type: `ChartSliderProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `noValueText` | `string` | `"no value"` | What a screen reader hears for a missing value. |

## ChartTable

Renders `<table>`. The same numbers as a table, with a row for each label and a column for each series.
