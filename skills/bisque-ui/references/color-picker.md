# Color Picker

Chooses a color from an area and sliders, as text, or from presets.

Source after `bisque copy`: `<copy>/color-picker/color-picker.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { ColorPickerRoot, ColorPickerArea, ColorPickerAreaCanvas, ColorPickerAreaThumb, ColorPickerSlider, ColorPickerSwatch, ColorPickerInput, ColorPickerChannelInput, ColorPickerEyeDropper, ColorPickerSwatches, ColorPickerSwatchItem } from "./bisque/color-picker/color-picker.rx"

<ColorPickerRoot aria-label="Accent color" defaultValue="#0ea5e9">
  <ColorPickerArea>
    <ColorPickerAreaCanvas />
    <ColorPickerAreaThumb />
  </ColorPickerArea>
  <ColorPickerSlider />
  <ColorPickerSlider channel="alpha" />
  <ColorPickerSwatch />
  <ColorPickerInput aria-label="Color" />
  <ColorPickerChannelInput channel="saturation" />
  <ColorPickerEyeDropper>Pick from the screen</ColorPickerEyeDropper>
  <ColorPickerSwatches aria-label="Presets">
    <ColorPickerSwatchItem value="#0ea5e9" aria-label="Sky" />
  </ColorPickerSwatches>
</ColorPickerRoot>
```

## ColorPickerRoot

Renders `<div>`. Groups the parts and holds the value, which it submits with a hidden input. Sets `--color-picker-color` to the value, for every part inside.

Props type: `ColorPickerRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The color, as any CSS color. Pass it with `onValueChange` to control the picker. |
| `defaultValue` | `string` | `"#000000"` | The color at first, when the picker isn't controlled, and what a form reset puts back. Default: black. |
| `onValueChange` | `(value: string) => void` |  | Called with the new color on every change, for each step of a drag too. |
| `onValueCommitted` | `(value: string) => void` |  | Called with the color once a change is final: a drag ends, or a key, a preset or a typed color sets it. |
| `space` | `ColorSpace` | `"hsv"` | Which space's channels the parts edit. |
| `format` | `ColorFormat` | `hex for hsv, else the space's own way` | How the value is written. Default: hex for `hsv`, else the space's own way. |
| `gamut` | `ColorGamut` | `"srgb"` | Which colors the value can be: `srgb`, `p3`, or `false` for any. |
| `disabled` | `boolean` | `false` | Whether the parts can be focused and changed, and the value submitted. |
| `readOnly` | `boolean` | `false` | The parts can be focused, but nothing changes the value. |
| `name` | `string` |  | The name the value is submitted under. Default: its field's. |
| `form` | `string` |  | The id of the form that submits it, when the picker is outside of it. |
| `getChannelLabel` | `(channel: ColorChannel) => string` | `"Hue", "Saturation"…` | Names a channel for screen readers. Default: `Hue`, `Saturation` and so on. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the picker is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-out-of-gamut` | Present while a drag holds a color outside the gamut. |
| `data-readonly` | Present when the picker is read-only. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## ColorPickerArea

Renders `<div>`. Edits two channels at once. Give it a size, and `background: var(--color-area-background)`: gradients for saturation with brightness or lightness. Others need a ColorPickerAreaCanvas.

Props type: `ColorPickerAreaProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `x` | `ColorChannel` | `saturation, red in srgb and chroma in oklch` | The channel across, from left to right. Default: `saturation`, `red` or `chroma`. |
| `y` | `ColorChannel` | `brightness or lightness, green in srgb` | The channel up, from bottom to top. Default: `brightness`, `lightness` or `green`. |

## ColorPickerAreaCanvas

Renders `<canvas>`. Paints the area, for channels that no gradient draws. `width` and `height` are how many points it paints (128 each). Give it a size in CSS.

Props type: `CanvasProps`

## ColorPickerAreaThumb

Renders `<div>`. Where the color is in the area: the part centres it there. It holds two range inputs, so draw its focus ring with `:has(:focus-visible)`.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the picker is disabled. |

## ColorPickerSlider

Renders `<input>`. Edits one channel. A native `<input type="range">` with its gradient in `--color-slider-background`.

Props type: `ColorPickerSliderProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `channel` | `ColorChannel` | `the one that the area doesn't` | The channel it edits. Default: the one that the area doesn't. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Vertical, its most is at the top. |

| Data attribute | Meaning |
| --- | --- |
| `data-channel` | The channel it edits. |
| `data-disabled` | Present when the picker is disabled. |
| `data-orientation` | `horizontal` or `vertical`. |
| `data-readonly` | Present when the picker is read-only. |

## ColorPickerChannelInput

Renders `<input>`. Edits one channel as a number, from 0 to 100, to 360 for `hue`, to 255 for `red`, `green` and `blue`, and to 0.4 for `chroma`. A native `<input type="number">`, which sets the color on <kbd>Enter</kbd>, when it is left and with its arrows.

Props type: `ColorPickerChannelInputProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `channel` (required) | `ColorChannel` |  | The channel it edits. |

| Data attribute | Meaning |
| --- | --- |
| `data-channel` | The channel it edits. |
| `data-disabled` | Present when the picker is disabled. |
| `data-readonly` | Present when the picker is read-only. |

## ColorPickerInput

Renders `<input>`. The value as text. Reads any CSS color on <kbd>Enter</kbd> or when it is left. Other text, and <kbd>Escape</kbd>, bring the value back.

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the picker is disabled. |
| `data-readonly` | Present when the picker is read-only. |

## ColorPickerSwatch

Renders `<span>`. Shows the color, with `background: var(--color-picker-color)`. An image to screen readers, named by the value.

Props type: `SpanProps`

## ColorPickerSwatches

Renders `<div>`. The preset colors, a radio group. Name it with `aria-label`.

Props type: `DivProps`

## ColorPickerSwatchItem

Renders `<input>`. One preset: a native radio, `:checked` while the picker has its color. Its own `--color-picker-color` is that color.

Props type: `ColorPickerSwatchItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The color it picks, as any CSS color. |

| Data attribute | Meaning |
| --- | --- |
| `data-readonly` | Present when the picker is read-only. |

## ColorPickerEyeDropper

Renders `<button>`. Picks a color from anywhere on the screen. Only Chrome and Edge on a computer can: in other browsers it is `hidden`.

Props type: `ButtonProps`
