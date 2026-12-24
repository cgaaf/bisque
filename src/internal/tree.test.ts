import { expect, test } from "vitest";
import { activeItem } from "./impl/list-data.ts";
import {
  ancestorKeys,
  closedSiblings,
  moveIn,
  moveOut,
  treeRows,
  type TreeNode,
  type TreeRow,
} from "./impl/tree.ts";

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const below = (limit: number) => Math.floor(random() * limit);

type Placed = { node: TreeNode; parents: string[]; position: number; size: number };

/** A tree up to four deep, with each item's parents (the nearest first) worked out as it is made. */
function randomTree(): { nodes: TreeNode[]; placed: Placed[] } {
  const placed: Placed[] = [];
  let count = 0;
  const make = (parents: string[]): TreeNode[] => {
    const size = below(5);
    return Array.from({ length: size }, (_, at) => {
      const node: TreeNode = { key: `k${count++}`, disabled: random() < 0.3 };
      placed.push({ node, parents, position: at + 1, size });
      if (parents.length < 3 && random() < 0.5) node.children = make([node.key, ...parents]);
      return node;
    });
  };
  return { nodes: make([]), placed };
}

/** Runs `law` on many random trees. It names what a case breaks through `check`; the first such case is returned. */
function firstBroken(
  law: (
    check: (ok: boolean, what: string) => void,
    tree: { nodes: TreeNode[]; placed: Placed[]; expanded: string[]; rows: TreeRow[] },
  ) => void,
): string | undefined {
  for (let run = 0; run < 10000; run += 1) {
    const { nodes, placed } = randomTree();
    const expanded = placed.filter(() => random() < 0.6).map(({ node }) => node.key);
    const failed: string[] = [];
    const check = (ok: boolean, what: string) => {
      if (!ok) failed.push(what);
    };
    law(check, {
      nodes,
      placed,
      expanded,
      rows: treeRows(nodes, expanded),
    });
    if (failed.length > 0) return `${failed.join("; ")}: ${JSON.stringify({ nodes, expanded })}`;
  }
  return undefined;
}

test("the rows are the items whose ancestors are all open, in order, each with its place", () => {
  const broken = firstBroken((check, { nodes, placed, expanded, rows }) => {
    const visible = placed.filter(({ parents }) => parents.every((key) => expanded.includes(key)));
    check(rows.map((row) => row.key).join() === visible.map(({ node }) => node.key).join(), "wrong rows");
    visible.forEach(({ node, parents, position, size }, at) => {
      const row = rows[at];
      if (!row) return;
      check(row.item === node && row.disabled === node.disabled, "wrong item");
      check(row.level === parents.length + 1, "wrong level");
      check(row.position === position && row.size === size, "wrong place");
      check(row.isBranch === (node.children !== undefined), "wrong branch");
      check(row.isExpanded === (row.isBranch && expanded.includes(node.key)), "wrong expanded");
    });
    for (const { node, parents } of placed)
      check(ancestorKeys(nodes, node.key).join() === parents.join(), "wrong ancestors");
  });
  expect(broken).toBeUndefined();
});

test("Right opens a branch or enters it, Left closes it or leaves it, and neither lands on a disabled item", () => {
  const broken = firstBroken((check, { placed, rows }) => {
    const parentsOf = new Map(placed.map(({ node, parents }) => [node.key, parents]));
    const enabled = (key: string) => rows.some((row) => row.key === key && !row.disabled);
    rows.forEach((row, index) => {
      const into = moveIn(rows, index);
      const inside = rows.find((other) => parentsOf.get(other.key)!.includes(row.key) && !other.disabled);
      if (row.isBranch && !row.isExpanded)
        check(JSON.stringify(into) === `{"expand":["${row.key}"]}`, "Right doesn't open");
      else
        check((into && "focus" in into ? into.focus : undefined) === inside?.key, "Right enters elsewhere");
      check(row.isBranch || into === undefined, "Right does something on a leaf");

      const out = moveOut(rows, index);
      if (row.isExpanded) check(JSON.stringify(out) === `{"collapse":"${row.key}"}`, "Left doesn't close");
      else {
        const nearest = parentsOf.get(row.key)!.find(enabled);
        check((out && "focus" in out ? out.focus : undefined) === nearest, "Left goes elsewhere");
        check(nearest !== undefined || out === undefined, "Left does something at the top");
      }

      const parent = parentsOf.get(row.key)![0];
      const beside = rows.filter(
        (other) =>
          parentsOf.get(other.key)![0] === parent && other.isBranch && !other.isExpanded && !other.disabled,
      );
      check(
        closedSiblings(rows, index).join() === beside.map((other) => other.key).join(),
        "* opens other branches",
      );
    });
  });
  expect(broken).toBeUndefined();
});

test("when branches close over the active item, the nearest enabled one still showing around it takes over", () => {
  const broken = firstBroken((check, { nodes, placed, expanded, rows }) => {
    const enabled = rows.flatMap((row, index) => (row.disabled ? [] : [index]));
    if (enabled.length === 0) return;
    const index = enabled[below(enabled.length)];
    const { key } = rows[index];
    const after = treeRows(
      nodes,
      expanded.filter(() => random() < 0.6),
    );
    const active = activeItem(after, { key, index }, (gone) => ancestorKeys(nodes, gone));
    const isThere = (candidate: string) => after.some((row) => row.key === candidate && !row.disabled);
    const parents = placed.find(({ node }) => node.key === key)!.parents;
    const expected = [key, ...parents].find(isThere);
    if (expected !== undefined) check(active.key === expected, "elsewhere");
    else check((active.key !== undefined) === after.some((row) => !row.disabled), "focus left with nowhere");
  });
  expect(broken).toBeUndefined();
});
