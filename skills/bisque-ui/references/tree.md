# Tree

Items inside items, opened and closed in place, to browse and select from.

Source after `bisque copy`: `<copy>/tree/tree.rx`. Parts are named exports of that file.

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

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tree` (required) | `Tree` |  | The tree, from `createTree(items, options)`. The options are `expanded` or `defaultExpanded` (keys of open branches) with `onExpandedChange`, `value` or `defaultValue` (selected keys) with `onValueChange`, and `multiple`. The tree has `rows`, `toggle(key)`, `setExpanded(keys)`, `selection` and `focus`. |

| Data attribute | Meaning |
| --- | --- |
| `data-multiple` | Present when more than one item can be selected. |

## TreeItem

Renders `<div>`. One visible row, with `role="treeitem"`, its level, its place among its siblings, and `aria-expanded` when it is a branch. It takes real focus: style the focused item with `:focus-visible`. A press selects it.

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

| Data attribute | Meaning |
| --- | --- |
| `data-branch` | Present when there is something to open or close. |
| `data-expanded` | Present while the branch is open. |
