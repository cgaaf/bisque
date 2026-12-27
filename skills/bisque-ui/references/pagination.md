# Pagination

Previous and next, numbered pages and ellipses, for moving through a long list.

Source after `bisque copy`: `<copy>/pagination/pagination.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { PaginationRoot, PaginationPrevious, PaginationItem, PaginationEllipsis, PaginationNext, pagination } from "./bisque/pagination/pagination.rx"

// The entries come from the root's context, so they are rendered by a component inside it.
component Pages() {
  c = use pagination
  <ul>
    {for item in c.items {
      <li>
        {if item.type == "page" {
          <PaginationItem value={item.value}>{item.value}</PaginationItem>
        } else {
          <PaginationEllipsis>…</PaginationEllipsis>
        }}
      </li>
    }}
  </ul>
}

<PaginationRoot count={…}>
  <PaginationPrevious />
  <Pages />
  <PaginationNext />
</PaginationRoot>
```

## PaginationRoot

Renders `<nav>`. A `<nav>` labelled "Pagination" that holds the current page and works out which pages and ellipses to show. Its context gives `page`, `pageCount`, `items` (the entries to render, each with a stable `key`) and `setPage`; render the items from a component inside it.

Props type: `PaginationRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` | `number` |  | The current page, from 1. Pass it with `onPageChange` to control the page, or read it from the URL for link-based pagination. It is clamped to the pages there are. |
| `defaultPage` | `number` | `1` | The page shown first, when the page isn't controlled. |
| `onPageChange` | `(page: number) => void` |  | Called with the new page when an item, Previous or Next button is pressed, in a change of its own: it may be an action that fetches the page without holding the control. Links don't call it; following them changes the page. |
| `count` | `number` |  | The number of items being paged through. With `pageSize` it gives the number of pages. Ignored when `pageCount` is given. |
| `pageSize` | `number` | `10` | Items per page, with `count`. |
| `pageCount` | `number` |  | The number of pages, when it is known directly. |
| `siblingCount` | `number` | `1` | Pages shown on each side of the current one. |
| `boundaryCount` | `number` | `1` | Pages always shown at the start and at the end. |

## PaginationItem

Renders `<button>`. A button that goes to one page. It is labelled "Page N" for assistive technology; pass your own `aria-label` to translate it. For a link, spread `paginationItem(use pagination, { value, href })` on an `<a>`.

Props type: `PaginationItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `number` |  | The page it goes to: an entry's `value` from the root's `items`. |

| Data attribute | Meaning |
| --- | --- |
| `data-current` | Present on the current page, beside `aria-current="page"`. |

## PaginationEllipsis

Renders `<span>`. A `<span>` that stands for the pages an ellipsis entry skips. It is `aria-hidden`: the page numbers on either side already say that pages are skipped.

Props type: `PaginationEllipsisProps`

## PaginationPrevious

Renders `<button>`. A button that goes to the previous page, disabled on the first. For a link, spread `paginationPrevious(use pagination, { href })` on an `<a>`: disabled, it has no `href`, `role="link"` and `aria-disabled="true"`.

Props type: `PaginationStepProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present on the first page, or when there are no pages. |

## PaginationNext

Renders `<button>`. A button that goes to the next page, disabled on the last. For a link, spread `paginationNext(use pagination, { href })` on an `<a>`: disabled, it has no `href`, `role="link"` and `aria-disabled="true"`.

Props type: `PaginationStepProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present on the last page, or when there are no pages. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `PaginationContext` is `use pagination`.
- `paginationItem(c: PaginationContext, o: PaginationItemOptions)`: A page. The current one has `aria-current="page"` and `data-current`. It is labelled "Page N" for assistive technology; pass your own `aria-label` to translate it.
- `paginationEllipsis()`: Hidden from assistive technology: the page numbers either side already say pages are skipped.
- `paginationPrevious(c: PaginationContext, o: PaginationStepOptions)`: Goes to the previous page; disabled on the first. Drop the consumer's handlers while disabled with `gateButtonHandlers(rest, disabled)` from ../button/button.rx, as the components below do.
- `paginationNext(c: PaginationContext, o: PaginationStepOptions)`: Goes to the next page; disabled on the last.

```ts
type PaginationItemOptions = {
  // The page this item goes to.
  value: number
  // Where the page is, for a link: spread the props on an `<a>`. Without it they are for a `<button>`. A link
  // doesn't change the page itself: pass the root a `page` read from the URL.
  href?: string
}
type PaginationStepOptions = {
  // Where the previous or next page is, for a link: spread the props on an `<a>`. Without it they are for a
  // `<button>`. A link doesn't change the page itself: pass the root a `page` read from the URL.
  href?: string
}
```
