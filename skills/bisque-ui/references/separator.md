# Separator

A line that divides content, horizontally or vertically.

Source after `bisque copy`: `<copy>/separator/separator.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { Separator } from "./bisque/separator/separator.rx"

<Separator />
```

## Separator

Renders `<hr>`. A line between pieces of content: an `<hr>`, which has the separator role and is horizontal by default. Style a vertical one with `[aria-orientation="vertical"]`.

Props type: `SeparatorProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `SeparatorOrientation` | `"horizontal"` | Which way the line runs. Only `vertical` writes an attribute, `aria-orientation="vertical"`. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `separator(orientation: SeparatorOrientation)`: What a separator is on an element that doesn't have the role itself (a <div> in a toolbar): the role, and both orientations spelled out. Separator's own <hr> needs none of it.

```ts
type SeparatorOrientation = "horizontal" | "vertical"
```
