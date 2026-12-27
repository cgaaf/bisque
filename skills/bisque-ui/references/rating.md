# Rating

A score picked from a row of stars, whole or half.

Source after `bisque copy`: `<copy>/rating/rating.rx`. Parts are named exports of that file.

## Anatomy

```rx
import { RatingRoot, RatingItem } from "./bisque/rating/rating.rx"

<RatingRoot aria-label="Rating">
  {for n in [1, 2, 3, 4, 5] {
    <RatingItem value={n}>★</RatingItem>
  }}
</RatingRoot>
```

## RatingRoot

Renders `<div>`. The rating: a [Radio Group](../radio/) with its props, whose value is a number. Name it with `aria-label`, `aria-labelledby` or a FieldLabel.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| null` |  | The score, or `null` for none. Pass it with `onValueChange` to control the rating. |
| `defaultValue` | `number \| null` |  | The score at first, and after a form reset. |
| `onValueChange` | `(value: number \| null) => void` |  | Called with the new score, or `null` when it was cleared by a press or a form reset. |
| `step` | `number` | `1` | The smallest difference between two scores. `0.5` splits every star in two. |
| `deselectable` | `boolean` | `false` | Whether a press on the checked score, or <kbd>Space</kbd> on it, clears it. |
| `previewOnHover` | `boolean` | `true` | Whether the stars show the score under a mouse or pen. |
| `getValueLabel` | `(value: number) => string` |  | Names the radio of each score, and the whole rating when it is read-only. |
| `readOnly` | `boolean` | `false` | Shows the score as one image, with any fraction. There are no radios then, so nothing is submitted. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-readonly` | Present when the field is read-only. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## RatingItem

Renders `<span>`. One star, a `<span>` around your icon. The radios that pick its scores lie over the icon.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number` |  | Which star this is, from 1. |

| Data attribute | Meaning |
| --- | --- |
| `data-filled` | Present when the score shown covers the whole star. |
| `data-highlighted` | Present on the stars up to the pointer, while it previews a score. |
| `data-partial` | Present when the score shown ends inside the star. |

| CSS variable | Meaning |
| --- | --- |
| `--rating-fill` | How much of the star the score shown covers, from 0 to 1. |
