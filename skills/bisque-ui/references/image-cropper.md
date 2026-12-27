# image-cropper

Source after `bisque copy`: `<copy>/image-cropper/image-cropper.rx`. Parts are named exports of that file.

## ImageCropperRoot

Renders `<div>`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `crop` | `ImageCrop` |  | The crop, in the image's own pixels, from the top left of the image as it shows. |
| `defaultCrop` | `ImageCrop` | `in the middle, four fifths of the largest, or all of it in a frame` |  |
| `onCropChange` | `(crop: ImageCrop) => void` |  | Every change, while dragging too, and what the crop is once an image has loaded. |
| `onCropCommitted` | `(crop: ImageCrop) => void` |  | When a change is final: once a drag, a pinch or the wheel ends, and on each key and button press. |
| `mode` | `"box" \| "frame"` |  | "box" moves and resizes a selection over the image. "frame" pans and zooms the image under a still one. |
| `aspectRatio` | `number` |  | Keeps the crop's width over its height, such as 1 or 16 / 9. |
| `minWidth` | `number` | `1` | The smallest the crop gets, in the image's pixels. |
| `minHeight` | `number` | `1` |  |
| `maxZoom` | `number` | `10` | How far it zooms. |
| `disabled` | `boolean` | `false` |  |
| `getCropLabel` | `(crop: ImageCrop) => string` | `such as "300 by 200 pixels, at 50, 0"` | What the crop is in words, for screen readers. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-dragging` |  |
| `data-error` |  |
| `data-loading` |  |
| `data-mode` |  |

## ImageCropperViewport

Renders `<div>`. The area the image shows in: all of it in a box, and as much as the frame leaves around the crop in a frame. Give it a size.

| Data attribute | Meaning |
| --- | --- |
| `data-dragging` |  |

## ImageCropperImage

Renders `<img>`. The image: a native <img>, with your `src` and `alt`.

## ImageCropperSelection

Renders `<div>`. The crop. The arrow keys move it, plus and minus zoom, and R turns the image.

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-dragging` |  |

## ImageCropperHandle

Renders `<div>`. Moves an edge or a corner of the selection, with a drag or the arrow keys. It has a place only: give it a size, and center it there with `translate: -50% -50%`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` (required) | `CropHandlePosition` |  | The edge or corner it moves, by compass: "n" is the top edge, "se" the bottom right corner. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-dragging` |  |
| `data-position` |  |

## ImageCropperZoom

Renders `<input>`. Zooms, from the largest crop to `maxZoom`: a native range input, in no form.

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |

## ImageCropperRotate

Renders `<button>`. Turns the image, and the crop with it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `angle` | `90 \| 180 \| -90` | `90` | How far it turns the image, clockwise. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |

## ImageCropperFlip

Renders `<button>`. Mirrors the image, and the crop with it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `"horizontal" \| "vertical"` | `"horizontal"` | Left to right, or top to bottom. |

| Data attribute | Meaning |
| --- | --- |
| `data-direction` |  |
| `data-disabled` | Present when the part is disabled. |
