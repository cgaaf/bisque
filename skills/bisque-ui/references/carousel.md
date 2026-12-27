# Carousel

Slides that show a page at a time, by scrolling.

Source after `bisque copy`: `<copy>/carousel/carousel.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { CarouselRoot, CarouselViewport, CarouselItem, CarouselPrevious, CarouselNext, CarouselIndicator, CarouselStatus, CarouselPlayToggle } from "./bisque/carousel/carousel.rx"

<CarouselRoot aria-label="Photos">
  <CarouselViewport>
    <CarouselItem>…</CarouselItem>
    <CarouselItem>…</CarouselItem>
  </CarouselViewport>
  <CarouselPlayToggle>…</CarouselPlayToggle>
  <CarouselPrevious>…</CarouselPrevious>
  <CarouselIndicator page={1} />
  <CarouselIndicator page={2} />
  <CarouselNext>…</CarouselNext>
  <CarouselStatus />
</CarouselRoot>
```

## CarouselRoot

Renders `<div>`. Holds the page and whether the carousel goes on by itself. Name it with `aria-label`. `--carousel-interval` is how long each page shows then.

Props type: `CarouselRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` | `number` |  | The page showing, from 1. Pass it with `onPageChange` to control the carousel: one that isn't taken is scrolled back from. |
| `defaultPage` | `number` | `1` | The page it starts on, when it isn't controlled. |
| `onPageChange` | `(page: number) => void` |  | Called with the new page when it is scrolled to, by a person or a part. |
| `slidesPerPage` | `number \| "auto"` | `1` | How many slides make a page: a number, or `auto` for as many as fit in the viewport. |
| `align` | `CarouselAlign` | `"start"` | Where a page comes to rest in the viewport. The first and the last stay at the ends. |
| `loop` | `boolean` | `false` | Next on the last page scrolls back to the first, and Previous on the first to the last. |
| `playing` | `boolean` |  | Whether it goes through the pages by itself. Pass it with `onPlayingChange` to control that. |
| `defaultPlaying` | `boolean` | `false` | Whether it does at first. Not when the person prefers less motion. |
| `onPlayingChange` | `(playing: boolean) => void` |  | Called when it starts or stops: by its toggle, or because the person took over. |
| `interval` | `number` | `5000` | How long each page shows then, in milliseconds. |
| `orientation` | `CarouselOrientation` | `"horizontal"` | Which way the slides scroll, and which arrow keys page. Vertical, give the viewport a height. |
| `getSlideLabel` | `(index: number, count: number) => string` | `"2 of 5"` | Names each slide for screen readers, from its index and how many there are. Default: `2 of 5`. |

| Data attribute | Meaning |
| --- | --- |
| `data-orientation` | `horizontal` or `vertical`. |
| `data-paused` | Present while that waits. |
| `data-playing` | Present while it goes on by itself. |

## CarouselViewport

Renders `<div>`. The part that scrolls: a flex row, or a column when vertical. Hide its scrollbar with `scrollbar-width: none`.

Props type: `DivProps`

## CarouselItem

Renders `<div>`. One slide. Give it a size in CSS.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-current` | Present on the slides of the current page. |

## CarouselPrevious

Renders `<button>`. Goes to the page before.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when there is no page that way. It stays focusable. |

## CarouselNext

Renders `<button>`. Goes to the page after.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when there is no page that way. It stays focusable. |

## CarouselIndicator

Renders `<button>`. Goes to a page. `hidden` when there is no such page.

Props type: `CarouselIndicatorProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` (required) | `number` |  | The page it goes to, from 1. |

| Data attribute | Meaning |
| --- | --- |
| `data-current` | Present when its page is the current one, beside `aria-current`. |

## CarouselStatus

Renders `<div>`. Writes which page is showing, as `2 / 5`. Screen readers hear it change, but not while the carousel goes on by itself.

Props type: `CarouselStatusProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `format` | `(page: number, pageCount: number) => string` | `"2 / 5"` | Writes it another way, from the page and how many there are. |

## CarouselPlayToggle

Renders `<button>`. Starts and stops going on by itself. Named `Play` or `Stop`: pass an `aria-label` for another language.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-paused` | Present while that waits. |
| `data-playing` | Present while it goes on by itself. |
