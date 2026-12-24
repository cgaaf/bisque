// Generated from tree.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function treeRows(nodes: import("./impl/tree.ts").TreeNode[], expanded: string[]): import("./impl/tree.ts").TreeRow[];
export declare function ancestorKeys(nodes: import("./impl/tree.ts").TreeNode[], key: string): string[];
export declare function treeKey(event: KeyboardEvent, rows: import("./impl/tree.ts").TreeRow[], index: number): { focus?: string, expand?: string[], collapse?: string } | undefined;
