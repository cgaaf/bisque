# Tree

Items inside items, opened and closed in place, to browse and select from.

Source after `bisque copy`: `<copy>/tree/tree.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { createTree, TreeRoot, TreeItem, TreeItemToggle } from "./bisque/tree/tree.rx"

tree = createTree(items, {})
rows key key = tree.rows

<TreeRoot tree={tree}>
  {for row in rows {
    <TreeItem row={row}>
      <TreeItemToggle />
    </TreeItem>
  }}
</TreeRoot>
```

## TreeRoot

Renders `<div>`. The tree itself, with `role="tree"`: one Tab stop, the keyboard, and the tree its items read. Label it with `aria-label` or `aria-labelledby`. The state comes from `createTree`, so the component that loops over the rows holds it.

Props type: `TreeRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tree` (required) | `Tree` |  | The tree, from `createTree(items, options)`. The options are `expanded` or `defaultExpanded` (keys of open branches) with `onExpandedChange`, `value` or `defaultValue` (selected keys) with `onValueChange`, and `multiple`. The tree has `rows`, `toggle(key)`, `setExpanded(keys)`, `selection` and `focus`. |

| Data attribute | Meaning |
| --- | --- |
| `data-multiple` | Present when more than one item can be selected. |

## TreeItem

Renders `<div>`. One visible row, with `role="treeitem"`, its level, its place among its siblings, and `aria-expanded` when it is a branch. It takes real focus: style the focused item with `:focus-visible`. A press selects it.

Props type: `TreeItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `row` (required) | `TreeRow` |  | The row, from `tree.rows`. `row.item` is your own item, with whatever else you put in it. |

| Data attribute | Meaning |
| --- | --- |
| `data-branch` | Present when the item has `children`, also an empty list of them. |
| `data-disabled` | Present when the item is disabled. |
| `data-expanded` | Present while the branch is open. |
| `data-key` | The item's key. |
| `data-selected` | Present while the item is selected. |

| CSS variable | Meaning |
| --- | --- |
| `--tree-item-level` | How deep the item is, from 1. Indent by it. |

## TreeItemToggle

Renders `<span>`. Opens and closes its branch with a press, without selecting it. It is for the pointer: the keyboard has the arrow keys, and assistive technology hears `aria-expanded` on the item, so it is hidden from both. Render it on every item, so that names line up.

Props type: `SpanProps`

| Data attribute | Meaning |
| --- | --- |
| `data-branch` | Present when there is something to open or close. |
| `data-expanded` | Present while the branch is open. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `Tree` is `use tree`.
- `TreeItemContext` is `use treeItemState`.
- `createTree(items: TreeNode[], options: TreeOptions)`: The state of a tree, for TreeRoot. `items` is the nested data: `{ key, label, disabled, children }`, with keys that are unique in the whole tree. An item with `children` is a branch, even an empty one.
- `treeRoot(t: Tree)`
- `treeItem(t: Tree, row: TreeRow)`
- `treeItemToggle(c: TreeItemContext)`: Opens and closes its branch with a press, without selecting it. It is for the pointer only: the keyboard has Left and Right, and assistive technology has `aria-expanded`. On an item that is no branch it is an empty space as wide.

```ts
type TreeOptions = {
  // The keys of the open branches, when the caller holds them.
  expanded?: string[]
  defaultExpanded?: string[]
  onExpandedChange?: (expanded: string[]) => void
  // Whether more than one item can be selected. Default: false.
  multiple?: boolean
  // The selected keys, when the caller holds them.
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}
```
