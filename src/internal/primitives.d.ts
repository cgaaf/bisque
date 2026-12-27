// Generated from primitives.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function enabledKeys(items: import("./impl/list-data.ts").ListItem[]): string[];
export declare function rangeBetween(keys: string[], from: string, to: string): string[];
export declare function withKeys(selected: string[], added: string[]): string[];
export declare function withoutKeys(selected: string[], removed: string[]): string[];
export declare function keyTest(keys: string[]): (key: string) => boolean;
export declare function createViewport(scroller: HTMLElement | undefined): [number, number];
export declare function firstRow(top: number, height: number, rowHeight: number, count: number, overscan: number): number;
export declare function endRow(top: number, height: number, rowHeight: number, count: number, overscan: number): number;
export declare function renderedRows(start: number, end: number, keep: number | undefined, count: number): number[];
export declare function createKeptRows(rows: any[]): any[];
export declare function scrollRowIntoView(scroller: HTMLElement | undefined, index: number, rowHeight: number): void;
export declare function createActiveItem(items: import("./impl/list-data.ts").ListItem[], first: string | undefined, successors: ((key: string) => string[]) | undefined): [import("./impl/list-data.ts").ActiveItem, (key: string) => void];
export declare function createListKeys(): (event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], index: number, loop: boolean, list: HTMLElement | undefined) => number | undefined;
export declare function createRowFocus(list: HTMLElement | undefined, active: import("./impl/list-data.ts").ActiveItem): void;
export declare function rowKey(target: EventTarget | null, itself: boolean): string | undefined;
export declare function gridMove(event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], index: number, list: HTMLElement | undefined): number | undefined;
export declare function enterList(event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], list: HTMLElement): void;
