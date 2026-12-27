// Generated from dom.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function createPresence(present: boolean, element: HTMLElement | undefined): [boolean, "starting" | "ending" | undefined];
export declare function createKeptFocus(container: HTMLElement | undefined, active: boolean): void;
export declare function createRovingFocus(container: HTMLElement | undefined, options: { orientation: "horizontal" | "vertical"; loop: boolean; typeahead?: (key: string, items: HTMLElement[], index: number) => number; tabStop: boolean; skips?: (event: KeyboardEvent, step: number) => boolean }): void;
export declare function staysInField(event: KeyboardEvent, step: number): boolean;
export declare function skipsInToolbar(event: KeyboardEvent, step: number): boolean;
export declare function createTypeahead(): (key: string, items: HTMLElement[], index: number) => number;
export declare function focusElement(element: HTMLElement | undefined): void;
export declare function clickElement(element: HTMLElement | undefined): void;
export declare function focusListItem(container: HTMLElement | undefined, which: "first" | "last" | "current"): void;
