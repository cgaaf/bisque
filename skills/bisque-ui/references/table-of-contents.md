# Table of Contents

A list of links to a document's sections that marks the one being read.

Source after `bisque copy`: `<copy>/table-of-contents/table-of-contents.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { TableOfContentsRoot, TableOfContentsLink, TableOfContentsIndicator } from "./bisque/table-of-contents/table-of-contents.rx"

<TableOfContentsRoot aria-label="On this page">
  <ul>
    <li>
      <TableOfContentsLink href="#install" />
      <ul>
        <li><TableOfContentsLink href="#requirements" /></li>
      </ul>
    </li>
  </ul>
  <TableOfContentsIndicator />
</TableOfContentsRoot>
```

## TableOfContentsRoot

Renders `<nav>`. A `<nav>` that follows which section of the document is being read and marks the link to it. The sections are the targets of the fragment links inside it. Label it with `aria-label`.

Props type: `TableOfContentsRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `activeId` | `string` |  | The id of the section to mark. Pass it with `onActiveChange` to decide which link is marked yourself. |
| `onActiveChange` | `(id: string \| undefined) => void` |  | Called with the id of the new active section when the scroll position names another one or a link is clicked; `undefined` before the first heading reaches the line. |
| `offset` | `number` | `0` | How far below the top of the scroll container a heading counts as reached, in px: the height of a sticky header. Keep the headings' `scroll-margin-top` no larger. |
| `container` | `HTMLElement` |  | The element that scrolls the sections. Without it, the page's own scroll is followed. |

## TableOfContentsLink

Renders `<a>`. A fragment link to one section. It carries `aria-current="location"` while its section is active; clicking it makes it active at once.

Props type: `TableOfContentsLinkProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | `#` and the id of the section's heading: `"#install"`. |

| Data attribute | Meaning |
| --- | --- |
| `data-active` | Present while the link's section is active. |

## TableOfContentsIndicator

Renders `<span>`. A decorative element that follows the active link, placed with CSS variables measured against the root. Place it inside the root and give the root `position: relative`. It is rendered only while a link is active.

Props type: `SpanProps`

| CSS variable | Meaning |
| --- | --- |
| `--active-link-top` | The active link's top edge, from the root's padding box. |
| `--active-link-left` | The active link's left edge, from the root's padding box. |
| `--active-link-width` | The active link's width. |
| `--active-link-height` | The active link's height. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `TableOfContentsContext` is `use tableOfContents`.
- `tableOfContentsLink(c: TableOfContentsContext, href: string | undefined)`: A link to one section, `href="#id"`. Clicking it (or Enter) makes it active at once, before and while the page scrolls; that is handled by the root, so any `<a href="#id">` inside the root behaves the same, and this function only marks the active one.
- `tableOfContentsIndicator(c: TableOfContentsContext)`: Follows the active link. Its position and size are CSS variables relative to the root (give the root `position: relative`): `--active-link-top`, `--active-link-left`, `--active-link-width`, `--active-link-height`. Hidden until the active link has a size. Place it inside the root.
