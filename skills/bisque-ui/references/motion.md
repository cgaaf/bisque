# Motion

Smooth movement for what an app adds, removes and rearranges.

Source after `bisque copy`: `<copy>/motion/motion.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { MotionRoot } from "./bisque/motion/motion.rx"

<MotionRoot change={order}>
  {for id in order { <Row id={id} /> }}
</MotionRoot>
```

## MotionRoot

Renders `<div>`. Holds the children that come, go and change places. Its `transition` is how long and how they move: `transition: height 300ms ease`. A new child has `data-entering` until its animation ends, and one that was removed is kept with `data-ending-style` until its own does.

Props type: `MotionRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `change` (required) | `unknown` |  | What the children depend on: a value, or a list of several. They move when it changes, and at no other time. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `motionRoot(change: unknown)`: Spread on the element that holds the children, where that is a part of its own, such as a SortableRoot or a card.
