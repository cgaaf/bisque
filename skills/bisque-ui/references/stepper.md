# Stepper

A task split into steps, each a button that goes back to it, with Back and Next.

Source after `bisque copy`: `<copy>/stepper/stepper.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { StepperRoot, StepperList, StepperItem, StepperTrigger, StepperTitle, StepperDescription, StepperPanel, StepperPrevious, StepperNext } from "./bisque/stepper/stepper.rx"

<StepperRoot aria-label="Checkout">
  <StepperList>
    <StepperItem value="address">
      <StepperTrigger>
        <StepperTitle>Address</StepperTitle>
      </StepperTrigger>
      <StepperDescription>Where to send it</StepperDescription>
    </StepperItem>
  </StepperList>
  <StepperPanel value="address" />
  <StepperPrevious>Back</StepperPrevious>
  <StepperNext>Next</StepperNext>
</StepperRoot>
```

## StepperRoot

Renders `<div>`. The stepper: a `<div role="group">` to name with `aria-label`. It holds which step is current.

Props type: `StepperRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The current step's value. Pass it with `onValueChange` to control the stepper. |
| `defaultValue` | `string` |  | The step current at first. Without it, the first step. |
| `onValueChange` | `(value: string) => void` |  | Called with the step's value when a person moves to another step. The first step being current by default never calls it. |
| `linear` | `boolean` | `true` | Whether steps are taken in order: back to any step, and forward only to the next one, or past steps that are `completed` or disabled. |
| `orientation` | `StepperOrientation` | `"horizontal"` | Which arrow keys move between the steps: Left and Right, or Up and Down. |

| Data attribute | Meaning |
| --- | --- |
| `data-orientation` | The orientation: `horizontal` or `vertical`. |

## StepperList

Renders `<ol>`. The steps: an `<ol>` with one Tab stop, on the current step.

Props type: `StepperListProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `loopFocus` | `boolean` | `true` | Whether the arrow keys wrap around at the ends. |

| Data attribute | Meaning |
| --- | --- |
| `data-orientation` | The orientation: `horizontal` or `vertical`. |

## StepperItem

Renders `<li>`. One step: an `<li>`. Its state is on it for its marker, title and line to follow.

Props type: `StepperItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Names the step. |
| `disabled` | `boolean` | `false` | The step can't be chosen, and Back and Next skip it. |
| `completed` | `boolean` | `false` | The step is done although it comes after the current one: a linear stepper lets people go past it. Steps before the current one are done without it. |

| Data attribute | Meaning |
| --- | --- |
| `data-complete` | Present on a step before the current one, and on one marked `completed`. |
| `data-current` | Present on the current step. |
| `data-disabled` | Present on a step that can't be chosen now: disabled, or out of reach in a linear stepper. |
| `data-orientation` | The orientation: `horizontal` or `vertical`. |
| `data-upcoming` | Present on a step after the current one that isn't `completed`. |

## StepperTrigger

Renders `<button>`. The step's button. It is named by the step's StepperTitle, or by its own content, and described by its StepperDescription.

Props type: `ButtonProps`

## StepperTitle

Renders `<span>`. Names the step's button, from inside it or beside it.

Props type: `SpanProps`

## StepperDescription

Renders `<span>`. Describes the step's button to screen readers.

Props type: `SpanProps`

## StepperPanel

Renders `<div>`. A step's content, in the page while the step is current and labelled by its button.

Props type: `StepperPanelProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The step whose content this is. |
| `keepMounted` | `boolean` | `false` | Keeps the panel in the page, hidden, while its step isn't current, so what was typed in it stays. |

| Data attribute | Meaning |
| --- | --- |
| `data-orientation` | The orientation: `horizontal` or `vertical`. |

## StepperPrevious

Renders `<button>`. Goes to the nearest step before the current one that isn't disabled.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when there is no step to go to. The button has `aria-disabled` and keeps its focus. |

## StepperNext

Renders `<button>`. Goes to the nearest step after the current one that isn't disabled.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when there is no step to go to. The button has `aria-disabled` and keeps its focus. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `StepperContext` is `use stepper`.
- `StepperItemContext` is `use stepperItem`.
- `stepperTrigger(c: StepperContext, s: StepperItemContext)`: The step's button. One out of reach keeps its place among the arrow keys, so people still hear what is ahead.
- `stepperPrevious(c: StepperContext)`
- `stepperNext(c: StepperContext)`
