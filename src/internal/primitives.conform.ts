// Generated from primitives.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/primitives.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["enabledKeys"], (items: import("./impl/list-data.ts").ListItem[]) => string[]>,
  Conforms<Implementation["rangeBetween"], (keys: string[], from: string, to: string) => string[]>,
  Conforms<Implementation["withKeys"], (selected: string[], added: string[]) => string[]>,
  Conforms<Implementation["withoutKeys"], (selected: string[], removed: string[]) => string[]>,
  Conforms<Implementation["keyTest"], (keys: string[]) => (key: string) => boolean>,
  Conforms<Implementation["createViewport"], (scroller: Accessor<HTMLElement | undefined>) => [Accessor<number>, Accessor<number>]>,
  Conforms<Implementation["firstRow"], (top: number, height: number, rowHeight: number, count: number, overscan: number) => number>,
  Conforms<Implementation["endRow"], (top: number, height: number, rowHeight: number, count: number, overscan: number) => number>,
  Conforms<Implementation["renderedRows"], (start: number, end: number, keep: number | undefined, count: number) => number[]>,
  Conforms<Implementation["createKeptRows"], (rows: Accessor<any[]>) => Accessor<any[]>>,
  Conforms<Implementation["scrollRowIntoView"], (scroller: HTMLElement | undefined, index: number, rowHeight: number) => void>,
  Conforms<Implementation["createActiveItem"], (items: Accessor<import("./impl/list-data.ts").ListItem[]>, first: string | undefined, successors: Accessor<((key: string) => string[]) | undefined>) => [Accessor<import("./impl/list-data.ts").ActiveItem>, (key: string) => void]>,
  Conforms<Implementation["createListKeys"], () => (event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], index: number, loop: boolean, list: HTMLElement | undefined) => number | undefined>,
  Conforms<Implementation["createRowFocus"], (list: Accessor<HTMLElement | undefined>, active: Accessor<import("./impl/list-data.ts").ActiveItem>) => void>,
  Conforms<Implementation["rowKey"], (target: EventTarget | null, itself: boolean) => string | undefined>,
  Conforms<Implementation["gridMove"], (event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], index: number, list: HTMLElement | undefined) => number | undefined>,
  Conforms<Implementation["enterList"], (event: KeyboardEvent, items: import("./impl/list-data.ts").ListItem[], list: HTMLElement) => void>,
];
