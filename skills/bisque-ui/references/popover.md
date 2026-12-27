# Popover

An accessible popup anchored to a button.

Source after `bisque copy`: `<copy>/popover/popover.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { PopoverRoot, PopoverTrigger, PopoverPopup, PopoverArrow, PopoverTitle, PopoverDescription, PopoverClose } from "./bisque/popover/popover.rx"

<PopoverRoot>
  <PopoverTrigger />
  <PopoverPopup>
    <PopoverArrow />
    <PopoverTitle />
    <PopoverDescription />
    <PopoverClose />
  </PopoverPopup>
</PopoverRoot>
```

## PopoverRoot

Renders no element of its own. Holds the popover's open state and shares it with the parts inside it.

Props type: `PopoverRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Whether the popover is open. Pass it with `onOpenChange` to control the popover. |
| `defaultOpen` | `boolean` | `false` | Whether the popover is open at first, when it isn't controlled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called with the new state after the browser or a part opened or closed the popover. A press outside and Escape can't be refused: a controlled popover that keeps `open` true is shown again. It is called in a change of its own, after the popover's: a request it starts, or a handler that is itself an action, doesn't hold the popover or hide it again after the browser showed it. |

## PopoverTrigger

Renders `<button>`. The button that opens and closes the popover. The browser's `popovertarget` does both on a press.

Props type: `PopoverTriggerProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `openOnHover` | `boolean` | `false` | Whether resting the pointer on the trigger also opens the popover. A press still toggles it. |
| `delay` | `number` | `300` | With `openOnHover`: how long the pointer rests on the trigger before it opens, in ms. |
| `closeDelay` | `number` | `0` | With `openOnHover`: how long after the pointer leaves trigger and popup before it closes, in ms. |

| Data attribute | Meaning |
| --- | --- |
| `data-popup-open` | Present on the trigger while its popup is open. |

## PopoverTriggerGroup

Renders `<div>`. Holds any number of triggers for this one popover, each a plain button with `{...popoverGroupTrigger(value)}`, in place of a `PopoverTrigger`.

Props type: `PopoverTriggerGroupProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onValueChange` | `(value: string) => void` |  | Called with the value of the trigger that is pressed, before the popup opens. Show what it stands for in the popup. |

| Data attribute | Meaning |
| --- | --- |
| `data-popover-value` |  |

## PopoverPopup

Renders `<div>`. The popup: an element with `popover="auto"`, placed against the trigger with CSS anchor positioning. Style it with `:popover-open`, `::backdrop` and `@starting-style`.

Props type: `PopoverPopupProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Which side of the trigger it sits on; the browser flips it when it doesn't fit. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Which edge of the trigger it lines up with. |
| `sideOffset` | `number` | `0` | Gap between trigger and popup, in pixels. |
| `alignOffset` | `number` |  | How far the popup is moved along the trigger's edge from its `align` position, in pixels. |

## PopoverTitle

Renders `<h2>`. A heading that names the popup. The popup's `aria-labelledby` points at it.

Props type: `HeadingProps`

## PopoverDescription

Renders `<p>`. A paragraph that describes the popup. The popup's `aria-describedby` points at it.

Props type: `ParagraphProps`

## PopoverClose

Renders `<button>`. A button that closes the popover.

Props type: `ButtonProps`

## PopoverArrow

Renders `<div>`. An element placed on the popup's edge that faces the trigger, centred on the trigger. It follows the popup when the browser flips it. Give it a shape in CSS and turn it per `data-side`.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-side` | Which side of the trigger the popup is on. Absent until the popup first opens; a close keeps the last side. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `PopoverContext` is `use popover`.
- `popoverTrigger(c: PopoverContext, props: { openOnHover?: boolean; delay?: number; closeDelay?: number })`: Spread on a <button>: the browser's `popovertarget` does the opening and closing on a press. With `openOnHover`, hovering opens it too; leaving closes only what hover opened, and a press while hover has it open keeps it open instead of toggling it shut.
- `popoverTriggerGroup(c: PopoverContext, props: { onValueChange?: (value: string) => void })`: Spread on the element that holds the triggers.
- `popoverGroupTrigger(value: string)`: The attributes of a button in a PopoverTriggerGroup. The group adds `data-popup-open` to the one whose popup is open.
- `popoverPopup(c: PopoverContext, place: PlacementProps)`
- `popoverClose(c: PopoverContext)`
- `popoverArrow(c: PopoverContext)`: Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
