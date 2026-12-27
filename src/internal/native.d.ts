// Generated from native.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function createNativeDialog(element: HTMLDialogElement | undefined, open: boolean, modal: boolean, onRequestClose: (reason: "escape-key" | "outside-press" | "close") => void): void;
export declare function createNativePopover(element: HTMLElement | undefined, open: boolean, source: HTMLElement | undefined, onOpenChange: (open: boolean) => void): void;
export declare function createOpened(open: boolean, element: HTMLElement | undefined): boolean;
export declare function anchoredStyle(side: "top" | "bottom" | "left" | "right", align: "start" | "center" | "end", sideOffset: number, alignOffset: number, opened: boolean): any;
export declare function createPlacement(element: HTMLElement | undefined, anchor: HTMLElement | undefined, open: boolean): any;
export declare function arrowStyle(placement: any): any;
