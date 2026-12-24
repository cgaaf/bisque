// Generated from tree.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
type Implementation = typeof import("./impl/tree.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["treeRows"], (nodes: import("./impl/tree.ts").TreeNode[], expanded: string[]) => import("./impl/tree.ts").TreeRow[]>,
  Conforms<Implementation["ancestorKeys"], (nodes: import("./impl/tree.ts").TreeNode[], key: string) => string[]>,
  Conforms<Implementation["treeKey"], (event: KeyboardEvent, rows: import("./impl/tree.ts").TreeRow[], index: number) => { focus?: string, expand?: string[], collapse?: string } | undefined>,
];
