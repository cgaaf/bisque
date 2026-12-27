// Generated from native.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function createNativeDialog(element: HTMLDialogElement | undefined, open: boolean, modal: boolean, onRequestClose: (reason: "escape-key" | "outside-press" | "close") => void): [boolean, () => void];
export declare function createNativePopover(element: HTMLElement | undefined, open: boolean, source: HTMLElement | undefined, onOpenChange: (open: boolean) => void): [boolean, () => void];
export declare function createOnce(when: boolean): boolean;
export declare function createPopupProps(popover: { popupId: string; mounted: () => boolean; placement: any; setPopup: (element: HTMLElement) => void }, mode: "auto" | "manual", place: import("./impl/native.ts").PlacementProps, side: () => "top" | "bottom" | "left" | "right", align: "start" | "center" | "end"): any;
export declare function createPlacement(element: HTMLElement | undefined, anchor: HTMLElement | undefined, open: boolean): any;
export declare function arrowStyle(placement: any): any;
