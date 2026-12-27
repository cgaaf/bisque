# Image Cropper

Chooses the part of an image to keep.

Source after `bisque copy`: `<copy>/image-cropper/image-cropper.rx`. Parts are named exports of that file.

## Anatomy

```rx
import { ImageCropperRoot, ImageCropperViewport, ImageCropperImage, ImageCropperSelection, ImageCropperHandle, ImageCropperZoom, ImageCropperRotate, ImageCropperFlip } from "./bisque/image-cropper/image-cropper.rx"

<ImageCropperRoot aria-label="Photo">
  <ImageCropperViewport>
    <ImageCropperImage src={src} alt="A lake" />
    <ImageCropperSelection />
    <ImageCropperHandle position="nw" />
    <ImageCropperHandle position="se" />
  </ImageCropperViewport>
  <ImageCropperZoom />
  <ImageCropperRotate>Rotate</ImageCropperRotate>
  <ImageCropperFlip>Flip</ImageCropperFlip>
</ImageCropperRoot>
```

## ImageCropperRoot

Renders `<div>`. Groups the parts and holds the crop. Name it with `aria-label`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `crop` | `ImageCrop` |  | The crop. Pass it with `onCropChange` to control the cropper; `undefined` starts with the default one. |
| `defaultCrop` | `ImageCrop` | `in the middle, four fifths of the largest, or all of it in a frame` | The crop at first, when the cropper isn't controlled. Default: the middle four fifths of the image at the ratio, or all it can be in a frame. |
| `onCropChange` | `(crop: ImageCrop) => void` |  | Called with the new crop on every change, for each step of a drag too, and with the first one when an image has loaded. |
| `onCropCommitted` | `(crop: ImageCrop) => void` |  | Called with the crop once a change is final: a drag, a pinch or the wheel ends, or a key or a button changes it. |
| `mode` | `"box" \| "frame"` |  | `box` moves and resizes a selection over the image. `frame` keeps the selection still, and pans and zooms the image under it. |
| `aspectRatio` | `number` |  | Keeps the crop's width over its height, such as `1` or `16 / 9`. |
| `minWidth` | `number` | `1` | The narrowest the crop gets, in the image's pixels. |
| `minHeight` | `number` | `1` | The shortest the crop gets, in the image's pixels. |
| `maxZoom` | `number` | `10` | How far the image can be zoomed. 1 is the largest crop. |
| `disabled` | `boolean` | `false` | Whether the parts can be focused and change the crop. |
| `getCropLabel` | `(crop: ImageCrop) => string` | `such as "300 by 200 pixels, at 50, 0"` | Says the crop in words for screen readers. Default: such as `300 by 200 pixels, at 50, 0`. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the cropper is disabled. |
| `data-dragging` | Present during a drag. |
| `data-error` | Present when the image failed to load. |
| `data-loading` | Present until an image has loaded. |
| `data-mode` | `box` or `frame`. |

## ImageCropperViewport

Renders `<div>`. The area the image shows in. Give it a size. In a frame, a drag on it pans the image, and a pinch or the wheel zooms it.

| Data attribute | Meaning |
| --- | --- |
| `data-dragging` | Present during a drag. |

| CSS variable | Meaning |
| --- | --- |
| `--image-cropper-aspect-ratio` | The image's shape as it shows, turned, such as `3 / 2`, once it has loaded. |
| `--image-cropper-scale` | How large a pixel of the image shows, for parts of your own inside the viewport. |

## ImageCropperImage

Renders `<img>`. The image: a native `<img>`. Give it `src` and `alt`.

## ImageCropperSelection

Renders `<div>`. The part to keep. A drag moves it, and so do the arrow keys. Hidden until an image has loaded.

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while nothing can change: it is disabled, or no image has loaded. |
| `data-dragging` | Present during a drag. |

## ImageCropperHandle

Renders `<div>`. Moves an edge or a corner of the selection, with a drag or the arrow keys. Place it after the selection, not inside it. Hidden in a frame.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` (required) | `CropHandlePosition` |  | What it moves, by compass: `n` is the top edge, `se` the bottom right corner. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while nothing can change: it is disabled, or no image has loaded. |
| `data-dragging` | Present while it is dragged. |
| `data-position` | Its `position`. |

## ImageCropperZoom

Renders `<input>`. Zooms about the middle of the crop: a native range input, which no form submits.

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while nothing can change: it is disabled, or no image has loaded. |

## ImageCropperRotate

Renders `<button>`. Turns the image, and the crop with it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `angle` | `90 \| 180 \| -90` | `90` | How far, in degrees clockwise: `90`, `180` or `-90`. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while nothing can change: it is disabled, or no image has loaded. |

## ImageCropperFlip

Renders `<button>`. Mirrors the image, and the crop with it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `"horizontal" \| "vertical"` | `"horizontal"` | Left to right (`horizontal`) or top to bottom (`vertical`). |

| Data attribute | Meaning |
| --- | --- |
| `data-direction` | Its `direction`. |
| `data-disabled` | Present while nothing can change: it is disabled, or no image has loaded. |
