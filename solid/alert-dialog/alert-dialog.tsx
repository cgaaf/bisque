// Generated from src/alert-dialog/alert-dialog.rx: change that.

// A dialog that interrupts to ask for a decision: always modal, `role="alertdialog"`, and not dismissed by a
// press outside (Escape still closes it). It is Dialog underneath: the parts read the `dialog` context from
// ../dialog/dialog.rx, so a custom part imports `dialog` and the `dialog*` props functions from there. Like
// Dialog, the popup is a native <dialog>: there is no Portal or Backdrop part (style `::backdrop`).
import { omit } from "solid-js";
import {
  DialogRoot,
  DialogTrigger,
  DialogPopup,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "../dialog/dialog.tsx";
import {
  type ButtonProps,
  type DialogElementProps,
  type HeadingProps,
  type ParagraphProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type AlertDialogRootProps = {
  open?: boolean;
  // Whether it is open at first, when it isn't controlled. Default: false.
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
};

export function AlertDialogRoot(props: AlertDialogRootProps) {
  return (
    <DialogRoot
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      modal
      disablePointerDismissal
      role="alertdialog"
    >
      {props.children}
    </DialogRoot>
  );
}

export function AlertDialogTrigger(props: ButtonProps) {
  const rest = omit(props, "children");
  return <DialogTrigger {...rest}>{props.children}</DialogTrigger>;
}

export function AlertDialogPopup(props: DialogElementProps) {
  return <DialogPopup {...props}>{props.children}</DialogPopup>;
}

export function AlertDialogTitle(props: HeadingProps) {
  const rest = omit(props, "children");
  return <DialogTitle {...rest}>{props.children}</DialogTitle>;
}

export function AlertDialogDescription(props: ParagraphProps) {
  const rest = omit(props, "children");
  return <DialogDescription {...rest}>{props.children}</DialogDescription>;
}

export function AlertDialogClose(props: ButtonProps) {
  const rest = omit(props, "children");
  return <DialogClose {...rest}>{props.children}</DialogClose>;
}
