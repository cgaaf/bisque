// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type Selection } from "../primitives/selection.tsx";
import { type ListFocus } from "../primitives/list-focus.tsx";
import { type DivProps, type SpanProps, type PartProps, type TreeNode, type TreeRow } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TreeOptions = {
    expanded?: string[];
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[]) => void;
    multiple?: boolean;
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
};
export type Tree = {
    rows: TreeRow[];
    expanded: string[];
    setExpanded: (keys: string[]) => void;
    toggle: (key: string) => void;
    selection: Selection;
    focus: ListFocus;
};
export declare function createTree(items: Accessor<TreeNode[]>, options: Accessor<TreeOptions>): Accessor<Tree>;
export declare const tree: import("solid-js").Context<Accessor<Tree>>;
export declare function treeRoot(t: Accessor<Tree>): Accessor<PartProps>;
export type TreeRootProps = {
    tree: Tree;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function TreeRoot(props: TreeRootProps): JSX.Element;
export type TreeItemContext = {
    row: TreeRow;
    toggle: (key: string) => void;
};
export declare const treeItemState: import("solid-js").Context<Accessor<TreeItemContext>>;
export declare function treeItem(t: Accessor<Tree>, row: Accessor<TreeRow>): Accessor<PartProps>;
export type TreeItemProps = {
    row: TreeRow;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function TreeItem(props: TreeItemProps): JSX.Element;
export declare function treeItemToggle(c: Accessor<TreeItemContext>): Accessor<PartProps>;
export declare function TreeItemToggle(props: SpanProps): JSX.Element;
