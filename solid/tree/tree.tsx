// Generated from src/tree/tree.rx: change that.

// A tree view: items inside items, opened and closed in place, with selection. The WAI-ARIA Authoring Practices tree
// pattern.
//
// The tree is data, and what is rendered is the flat list of its visible rows, each saying its level and its place
// among its siblings (`aria-level`, `aria-posinset`, `aria-setsize`). So a tree is a list to the primitives it is
// made of: ../primitives/selection.rx and list-focus.rx here, and virtual-rows.rx for one that is long.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import { treeRows, ancestorKeys, treeKey } from "../../src/internal/impl/tree.ts";
import { createKeptRows, withKeys, withoutKeys, rowKey } from "../../src/internal/impl/primitives.ts";
import { createFields } from "../../src/internal/impl/shared.ts";
import { createSelection, selectionItem, type Selection } from "../primitives/selection.tsx";
import { createListFocus, listFocusItem, type ListFocus } from "../primitives/list-focus.tsx";
import { type DivProps, type SpanProps, type PartProps, type TreeNode, type TreeRow } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type TreeOptions = {
  // The keys of the open branches, when the caller holds them.
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[]) => void;
  // Whether more than one item can be selected. Default: false.
  multiple?: boolean;
  // The selected keys, when the caller holds them.
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
};

export type Tree = {
  // The visible rows, in order. Loop over a keyed equation of them: `rows key key = tree.rows`.
  rows: TreeRow[];
  expanded: string[];
  // Opens exactly these branches.
  setExpanded: (keys: string[]) => void;
  // Opens a closed branch, or closes an open one.
  toggle: (key: string) => void;
  selection: Selection;
  focus: ListFocus;
};

// The state of a tree, for TreeRoot. `items` is the nested data: `{ key, label, disabled, children }`, with keys that
// are unique in the whole tree. An item with `children` is a branch, even an empty one.
export function createTree(items: Accessor<TreeNode[]>, options: Accessor<TreeOptions>): Accessor<Tree> {
  // The owner's handler is called in a change of its own (`onFlush`), as createSelection's is.
  const setExpanded = action(function* (keys: string[]): Generator<unknown, void, any> {
    setUncontrolled(keys);
    if (options().onExpandedChange) {
      const report = options().onExpandedChange;
      onFlush(() => {
        report!(keys);
      });
    }
  });
  const toggle = action(function* (key: string): Generator<unknown, void, any> {
    setExpanded(expanded().includes(key) ? withoutKeys(expanded(), [key]) : [...expanded(), key]);
  });
  const initial = createMemo(() => untrack(() => [...(options().defaultExpanded ?? [])]));
  // Held as it is given, not seeded with a list: see createSelection.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  const expanded = createMemo(() => options().expanded ?? uncontrolled() ?? initial());
  const current = createMemo(() => treeRows(items(), expanded()));
  const rows = createKeptRows(current);
  const selection = createSelection(rows, options);
  // When a branch closes over the row that has focus, the branch takes over, whoever closed it.
  const focus = createListFocus(
    rows,
    createMemo(() => ({
      defaultActive: (options().value ?? options().defaultValue ?? [])[0],
      onMove: selection().follow,
      successors: (key) => ancestorKeys(items(), key),
    })),
  );
  const self = createFields(
    createMemo(() => ({
      rows: rows(),
      expanded: expanded(),
      setExpanded: setExpanded,
      toggle: toggle,
      selection: selection(),
      focus: focus(),
    })),
  );
  return self;
}

export const tree = createContext<Accessor<Tree>>();

export function treeRoot(t: Accessor<Tree>): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    // A key pressed in a control inside a row is that control's.
    if (rowKey(event.target, true) === undefined) {
      return;
    }
    const move = treeKey(event, t().rows, t().focus.index);
    if (move === undefined) {
      return;
    }
    event.preventDefault();
    if (move.focus !== undefined) {
      t().focus.setActive(move.focus);
    }
    if (move.collapse !== undefined) {
      t().toggle(move.collapse);
    }
    if (move.expand !== undefined && move.expand.length > 0) {
      t().setExpanded(withKeys(t().expanded, move.expand));
    }
  });
  const isMultiple = createMemo(() => t().selection.multiple);
  const own = createMemo(() => ({
    role: "tree",
    "aria-multiselectable": isMultiple() ? "true" : undefined,
    "data-multiple": isMultiple() ? "" : undefined,
  }));
  const list = createMemo(() => t().focus.list);
  // The tree's keys first: the list leaves a key alone that was handled.
  const keys = createMemo(() => mergeProps(list(), { onKeyDown: keyDown }));
  return createMemo<PartProps>(() => mergeProps(own(), keys()));
}

export type TreeRootProps = {
  // The tree, from `createTree`.
  tree: Tree;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function TreeRoot(props: TreeRootProps) {
  const own = treeRoot(createMemo(() => props.tree));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["tree"]));
  return (
    <TreeProvider value={createMemo(() => props.tree)}>
      <div {...merged()}>{props.children}</div>
    </TreeProvider>
  );
}

export type TreeItemContext = {
  row: TreeRow;
  toggle: (key: string) => void;
};

export const treeItemState = createContext<Accessor<TreeItemContext>>();

export function treeItem(t: Accessor<Tree>, row: Accessor<TreeRow>): Accessor<PartProps> {
  const focusable = listFocusItem(
    createMemo(() => t().focus),
    row,
  );
  const selectable = selectionItem(
    createMemo(() => t().selection),
    row,
  );
  const own = createMemo(() => ({
    role: "treeitem",
    "aria-level": row().level,
    "aria-posinset": row().position,
    "aria-setsize": row().size,
    "aria-expanded": row().isBranch ? (row().isExpanded ? "true" : "false") : undefined,
    "data-branch": row().isBranch ? "" : undefined,
    "data-expanded": row().isExpanded ? "" : undefined,
    style: { "--tree-item-level": row().level },
  }));
  const behaviour = createMemo(() => mergeProps(focusable(), selectable()));
  return createMemo<PartProps>(() => mergeProps(own(), behaviour()));
}

export type TreeItemProps = {
  // The row to render, from `tree.rows`.
  row: TreeRow;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function TreeItem(props: TreeItemProps) {
  const t = useContext(tree);
  const toggle = createMemo(() => t().toggle);
  const own = treeItem(
    t,
    createMemo(() => props.row),
  );
  const merged = createMemo(() => mergePropsExcept(own(), props, ["row"]));
  return (
    <TreeItemStateProvider value={createMemo(() => ({ row: props.row, toggle: toggle() }))}>
      <div {...merged()}>{props.children}</div>
    </TreeItemStateProvider>
  );
}

// Opens and closes its branch with a press, without selecting it. It is for the pointer only: the keyboard has Left and
// Right, and assistive technology has `aria-expanded`. On an item that is no branch it is an empty space as wide.
export function treeItemToggle(c: Accessor<TreeItemContext>): Accessor<PartProps> {
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (!c().row.isBranch || c().row.disabled) {
      return;
    }
    event.stopPropagation();
    c().toggle(c().row.key);
  });
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-branch": c().row.isBranch ? "" : undefined,
    "data-expanded": c().row.isExpanded ? "" : undefined,
    onClick: click,
  }));
}

export function TreeItemToggle(props: SpanProps) {
  const c = useContext(treeItemState);
  const own = treeItemToggle(c);
  const merged = createMemo(() => mergeProps(own(), props));
  return <span {...merged()}>{props.children}</span>;
}

// A context is its own provider. These are names JSX takes for a component.
const TreeProvider = tree;
const TreeItemStateProvider = treeItemState;
