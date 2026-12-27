# Collapsible

A panel that its trigger shows and hides.

Source after `bisque copy`: `<copy>/collapsible/collapsible.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { CollapsibleRoot, CollapsibleTrigger, CollapsiblePanel } from "./bisque/collapsible/collapsible.rx"

<CollapsibleRoot>
  <CollapsibleTrigger />
  <CollapsiblePanel />
</CollapsibleRoot>
```

## CollapsibleRoot

Renders `<details>`. The `<details>` element. It holds the open state and shares it with the parts inside it. Style it with `[open]`.

Props type: `CollapsibleRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Whether the panel is open. Pass it with `onOpenChange` to control the collapsible. |
| `defaultOpen` | `boolean` | `false` | Whether the panel is open at first, when it isn't controlled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the trigger asks to open or close the panel, and after the browser opened it by itself for find-in-page. A controlled collapsible follows `open`, and is closed again if `open` stays false. It is called in a change of its own, after the component's: a handler that starts a request, writes what a loading question reads, or is an action that awaits, never holds the component. |
| `disabled` | `boolean` | `false` | Whether the trigger is disabled: it ignores presses and keys and leaves the tab order. Find-in-page still opens the panel. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the collapsible is disabled. |

## CollapsibleTrigger

Renders `<summary>`. The `<summary>` that opens and closes the panel. It must be the first child of the root. A press asks the root rather than toggling the element, so a controlled `open` decides.

Props type: `SummaryProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the collapsible is disabled. |

## CollapsiblePanel

Renders `<div>`. The content after the summary, hidden by the browser while the collapsible is closed. Its measured size is written to CSS variables for animating its height.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-ending-style` | Present while the panel animates out. The `<details>` stays open until the panel's transitions and animations finish. |

| CSS variable | Meaning |
| --- | --- |
| `--collapsible-panel-height` | The panel's content height: in px while it opens and closes, `auto` once it is open. |
| `--collapsible-panel-width` | The panel's content width: in px while it opens and closes, `auto` once it is open. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `CollapsibleContext` is `use collapsible`.
- `collapsibleTrigger(c: CollapsibleContext)`: Spread on a <summary> that is the first child of the root's <details>: the toggling, focusability and the expanded state come from that element, and it works on no other. A press asks the root instead of toggling, so a controlled `open` decides and the close can animate.
- `collapsiblePanel(c: CollapsibleContext)`: The content after the summary. Its size is written to `--collapsible-panel-height` and `--collapsible-panel-width`: px while it opens and closes, `auto` once open. Animate `height` from 0 with both `details:not([open]) > .panel` and `@starting-style` (Chrome needs the second, Safari the first), and to 0 under `[data-ending-style]`.
