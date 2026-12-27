// A tree held as data, read as the flat list of its visible rows: what src/tree/ gives the primitives to select from,
// move focus in and render. Pure but for the text direction that `treeKey` reads.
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
export function treeRows(nodes: TreeNode[], expanded: string[]): TreeRow[] {
  const open = new Set(expanded);
  const rows: TreeRow[] = [];
  const visit = (siblings: TreeNode[], level: number) => {
    siblings.forEach((item, at) => {
      const { key, label, disabled, children } = item;
      const isExpanded = children !== undefined && open.has(key);
      rows.push({
        key,
        label,
        disabled,
        item,
        level,
        position: at + 1,
        size: siblings.length,
        isBranch: children !== undefined,
        isExpanded,
      });
      if (isExpanded) visit(children, level + 1);
    });
  };
  visit(nodes, 1);
  return rows;
}

/** The keys of the items that `key` is inside, the nearest first. None when it isn't in the tree. */
export function ancestorKeys(nodes: TreeNode[], key: string): string[] {
  const find = (siblings: TreeNode[]): string[] | undefined => {
    for (const node of siblings) {
      if (node.key === key) return [];
      const inside = node.children && find(node.children);
      if (inside) return [...inside, node.key];
    }
    return undefined;
  };
  return find(nodes) ?? [];
}

export type TreeMove =
  | { focus: string; expand?: undefined; collapse?: undefined }
  | { expand: string[]; focus?: undefined; collapse?: undefined }
  | { collapse: string; focus?: undefined; expand?: undefined };

/** What Right does on the row at `index`: opens a closed branch, and enters an open one at its first enabled row. */
export function moveIn(rows: TreeRow[], index: number): TreeMove | undefined {
  const row = rows[index];
  if (!row?.isBranch) return undefined;
  if (!row.isExpanded) return { expand: [row.key] };
  for (let at = index + 1; at < rows.length && rows[at].level > row.level; at += 1) {
    if (!rows[at].disabled) return { focus: rows[at].key };
  }
  return undefined;
}

/** What Left does on the row at `index`: closes an open branch, else goes to the nearest enabled row it is inside. */
export function moveOut(rows: TreeRow[], index: number): TreeMove | undefined {
  const row = rows[index];
  if (!row) return undefined;
  if (row.isExpanded) return { collapse: row.key };
  let level = row.level;
  for (let at = index - 1; at >= 0 && level > 1; at -= 1) {
    if (rows[at].level >= level) continue;
    level = rows[at].level;
    if (!rows[at].disabled) return { focus: rows[at].key };
  }
  return undefined;
}

/** The closed branches beside the row at `index`, itself included: what `*` opens. */
export function closedSiblings(rows: TreeRow[], index: number): string[] {
  const row = rows[index];
  if (!row) return [];
  // The first of the siblings, then on to the end of their parent.
  let at = index;
  while (at > 0 && rows[at - 1].level >= row.level) at -= 1;
  const keys: string[] = [];
  for (; at < rows.length && rows[at].level >= row.level; at += 1) {
    const { key, level, isBranch, isExpanded, disabled } = rows[at];
    if (level === row.level && isBranch && !isExpanded && !disabled) keys.push(key);
  }
  return keys;
}

/** What a key pressed on the row at `index` does in a tree beyond what it does in any list. */
export function treeKey(event: KeyboardEvent, rows: TreeRow[], index: number): TreeMove | undefined {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const { key, target } = event;
  if (key === "*") return { expand: closedSiblings(rows, index) };
  if (key !== "ArrowRight" && key !== "ArrowLeft") return undefined;
  const isRtl = target instanceof Element && getComputedStyle(target).direction === "rtl";
  return (key === "ArrowRight") === isRtl ? moveOut(rows, index) : moveIn(rows, index);
}
