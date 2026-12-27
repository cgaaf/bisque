# Segmented Control

A row of a few options, with an indicator that slides to the chosen one.

Source after `bisque copy`: `<copy>/segmented-control/segmented-control.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { SegmentedControlRoot, SegmentedControlItem, SegmentedControlIndicator } from "./bisque/segmented-control/segmented-control.rx"

<SegmentedControlRoot aria-label="View" defaultValue="list">
  <SegmentedControlIndicator />
  <SegmentedControlItem value="list">List</SegmentedControlItem>
  <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
</SegmentedControlRoot>
```

## SegmentedControlRoot

Renders `<div>`. The row: a RadioGroup, whose props it takes. Inside a FieldRoot it is the field's control.

Props type: `SegmentedControlRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `SegmentedControlOrientation` | `"horizontal"` | Which way the segments run, for your styles and for screen readers. The arrow keys of both axes move between them either way. |
| `followHover` | `boolean` | `false` | The indicator goes to the segment under the pointer, and back to the chosen one when the pointer leaves. |
| `value` | `string` |  | The value of the checked radio. Pass it with `onValueChange` to control the group. It may be read from an answer that is loading or guessed over (`value={setting}`); one that fails is left to the app's `errored` region. |
| `defaultValue` | `string` |  | The value checked at first, when the group isn't controlled. Without one, no radio is checked. The radio holding it carries the `checked` attribute, so a form reset checks it again. |
| `onValueChange` | `(value: string) => void` |  | Called with the new value. Not called when a form reset clears a group that has no default. |
| `disabled` | `boolean` | `false` | Disables every radio in the group natively. A radio disabled while it has focus (`disabled={pending? setting}`) takes focus back when it is enabled again, if focus hasn't moved elsewhere. |
| `readOnly` | `boolean` | `false` | The radios are focusable and the arrow keys move between them, but nothing is checked. |
| `required` | `boolean` | `false` | Sets the native `required` attribute on each radio: one must be checked for the form, or the Field, to be valid. Also sets `aria-required` on the group. |
| `name` | `string` |  | The radios' name: they submit the checked value under it with their form. Without one (and outside a named FieldRoot) a generated name groups them, and a form they are in submits the value under that name. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Inside a FieldRoot: present while the value differs from its initial one. |
| `data-disabled` | Present when the group is disabled, by its own prop or by its Field or Fieldset. |
| `data-filled` | Inside a FieldRoot: present while a radio is checked. |
| `data-focused` | Inside a FieldRoot: present while focus is on one of the radios. |
| `data-invalid` | Inside a FieldRoot: present when the field is invalid. |
| `data-orientation` | The orientation: `horizontal` or `vertical`. |
| `data-readonly` | Present when the group is read-only. |
| `data-touched` | Inside a FieldRoot: present once focus has been in the group and left it. |
| `data-valid` | Inside a FieldRoot: present when the field has been validated and is valid. |

## SegmentedControlItem

Renders `<label>`. One segment: a `<label>` around a native radio, named by its children. Draw its focus ring with `:has(:focus-visible)`.

Props type: `SegmentedControlItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The value the control holds, and the form submits, while this segment is chosen. |
| `disabled` | `boolean` | `false` | Disables the segment's radio natively: the arrow keys skip it. |

| Data attribute | Meaning |
| --- | --- |
| `data-checked` | Present on the chosen segment. |
| `data-disabled` | Present when the segment or the control is disabled. |

## SegmentedControlIndicator

Renders `<span>`. A box the browser keeps on the chosen segment. Give it a background and a `transition` of `inset`, and place it before the segments. Hidden while nothing is chosen.

Props type: `SpanProps`
