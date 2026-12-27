// Generated from src: change that.

import type { ListItem } from "./list-data.ts";
export interface TreeNode extends ListItem {
    /** What is inside. An item with a list is a branch, also when the list is empty (not loaded yet, say). */
    children?: TreeNode[];
}
export interface TreeRow extends ListItem {
    /** The item, as the tree was given it. */
    item: TreeNode;
    /** How deep it is; 1 at the top. */
    level: number;
    /** Its place among its siblings, from 1, and how many they are. */
    position: number;
    size: number;
    isBranch: boolean;
    isExpanded: boolean;
}
/** The rows to show: every item whose ancestors are all in `expanded`, in document order. */
export declare function treeRows(nodes: TreeNode[], expanded: string[]): TreeRow[];
/** The keys of the items that `key` is inside, the nearest first. None when it isn't in the tree. */
export declare function ancestorKeys(nodes: TreeNode[], key: string): string[];
export type TreeMove = {
    focus: string;
    expand?: undefined;
    collapse?: undefined;
} | {
    expand: string[];
    focus?: undefined;
    collapse?: undefined;
} | {
    collapse: string;
    focus?: undefined;
    expand?: undefined;
};
/** What Right does on the row at `index`: opens a closed branch, and enters an open one at its first enabled row. */
export declare function moveIn(rows: TreeRow[], index: number): TreeMove | undefined;
/** What Left does on the row at `index`: closes an open branch, else goes to the nearest enabled row it is inside. */
export declare function moveOut(rows: TreeRow[], index: number): TreeMove | undefined;
/** The closed branches beside the row at `index`, itself included: what `*` opens. */
export declare function closedSiblings(rows: TreeRow[], index: number): string[];
/** What a key pressed on the row at `index` does in a tree beyond what it does in any list. */
export declare function treeKey(event: KeyboardEvent, rows: TreeRow[], index: number): TreeMove | undefined;
