// Generated from overlay.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/overlay.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type Checked = [
  Conforms<Implementation["createHoverGroup"], (timeout: Accessor<number>) => any>,
  Conforms<Implementation["createHoverIntent"], (popover: Accessor<{ open: boolean; trigger: HTMLElement | undefined; popup: HTMLElement | undefined }>, enabled: () => boolean, options: () => { openDelay: number; closeDelay: number; hoverablePopup: boolean; focus: boolean; focusDelay: number; closeOnPress: boolean; group: any; stickOnPress?: boolean }, onOpenChange: (open: boolean, reason: "hover" | "focus" | "press" | "group") => void) => void>,
  Conforms<Implementation["createManualDismiss"], (popover: Accessor<{ open: boolean; trigger: HTMLElement | undefined; popup: HTMLElement | undefined }>, onDismiss: (reason: "escape-key" | "outside-press") => void) => void>,
  Conforms<Implementation["createTriggerGroup"], (popover: Accessor<{ open: boolean; trigger: HTMLElement | undefined; popup: HTMLElement | undefined; popupId: string; setOpen: (open: boolean) => void; setTrigger: (element: HTMLElement) => void }>, opens: "press" | "hover", attribute: string, onValueChange: (value: string) => void) => (area: HTMLElement) => void>,
];
