// Generated from props.d.rx by scripts/gen-dts.mjs. Do not edit.
export declare function mergeProps(internal: any, external: any): any;
export declare function mergePropsExcept(internal: any, external: any, except: string[]): any;
export declare function withoutHandlers(external: any, disabled: boolean): any;
export declare function createId(prefix: string): string;
export declare function preventDefaultBehavior(event: Event): void;
export declare function createElement(): [HTMLElement | undefined, (element: HTMLElement) => void];
export declare function createInputElement(): [HTMLInputElement | undefined, (element: HTMLInputElement) => void];
export declare function createDialogElement(): [HTMLDialogElement | undefined, (element: HTMLDialogElement) => void];
export declare function createRef(set: (element: any) => void): (element: any) => void;
export declare function createSafeProps(): any;
export declare function guardProps(safe: any, props: any, guarded: string[], ahead: string[]): void;
