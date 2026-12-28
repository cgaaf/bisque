// Generated from props.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/props.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["mergeProps"], (internal: any, external: any) => any>,
  Conforms<Implementation["mergePropsExcept"], (internal: any, external: any, except: string[]) => any>,
  Conforms<Implementation["withoutHandlers"], (external: any, disabled: boolean) => any>,
  Conforms<Implementation["createId"], (prefix: string) => string>,
  Conforms<Implementation["preventDefaultBehavior"], (event: Event) => void>,
  Conforms<Implementation["createElement"], () => [Accessor<HTMLElement | undefined>, (element: HTMLElement) => void]>,
  Conforms<Implementation["createInputElement"], () => [Accessor<HTMLInputElement | undefined>, (element: HTMLInputElement) => void]>,
  Conforms<Implementation["createDialogElement"], () => [Accessor<HTMLDialogElement | undefined>, (element: HTMLDialogElement) => void]>,
  Conforms<Implementation["createRef"], (set: (element: any) => void) => (element: any) => void>,
  Conforms<Implementation["createSafeProps"], () => any>,
  Conforms<Implementation["guardProps"], (safe: Accessor<any>, props: Accessor<any>, guarded: string[], ahead: string[]) => void>,
];
