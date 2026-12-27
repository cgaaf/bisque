// Generated from src/dialog/dialog.rx: change that.

// A dialog on the native <dialog> element. The browser provides the top layer, the inert page behind it, focus
// moving in and back out, Escape and the ::backdrop; this family adds the open state, ARIA labelling and the
// exit animation. There is no Portal and no Backdrop part: the popup is the <dialog>, styled with `[open]`,
// `::backdrop`, `@starting-style` and `[data-ending-style]`.
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, createId, createRef } from "../../src/internal/impl/props.ts";
import { createKeptFocus } from "../internal/dom.ts";
import { createNativeDialog } from "../../src/internal/impl/native.ts";
import {
  type ButtonProps,
  type DialogElementProps,
  type HeadingProps,
  type ParagraphProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type DialogContext = {
  open: boolean;
  // Whether it has ever been open: a popup renders its content from its first opening on. A function, so that this
  // object isn't rebuilt when it changes.
  mounted: () => boolean;
  modal: boolean;
  // "alertdialog" under AlertDialogRoot.
  role: "dialog" | "alertdialog";
  popupId: string;
  titleId: string | undefined;
  descriptionId: string | undefined;
  setOpen: (open: boolean) => void;
  setPopup: (element: HTMLDialogElement) => void;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
};

export const dialog = createContext<Accessor<DialogContext>>();

export type DialogRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // A modal dialog makes the rest of the page inert and locks its scroll. Default: true.
  modal?: boolean;
  // Whether Escape and a press outside close it. Default: true.
  dismissible?: boolean;
  // Whether a press outside is ignored (Escape still closes it). Default: false.
  disablePointerDismissal?: boolean;
  // The popup's role. AlertDialogRoot sets "alertdialog". Default: "dialog".
  role?: "dialog" | "alertdialog";
  children?: JSX.Element;
};

export function DialogRoot(props: DialogRootProps) {
  function mounted(): boolean {
    return built();
  }
  // The app's handler is called in a change of its own (`onFlush`), not in the one that opens or closes the
  // dialog: a handler that writes what a loading question reads (`id := next` with `details = await load(id)`), or
  // that is an action awaiting a request, holds its change until the answer lands, and the dialog would wait with it.
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next === isOpen()) {
      return;
    }
    setUncontrolled(next);
    // Ahead of the handler: it may reach for something in the dialog.
    if (next) {
      onFlush(() => {
        present();
      });
    }
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const requestClose = action(function* (
    reason: "escape-key" | "outside-press" | "close",
  ): Generator<unknown, void, any> {
    if (reason !== "close" && !(props.dismissible ?? true)) {
      return;
    }
    if (reason === "outside-press" && (props.disablePointerDismissal ?? false)) {
      return;
    }
    setOpen(false);
  });
  const writePopup = action(function* (element: HTMLDialogElement): Generator<unknown, void, any> {
    setPopupSignal(element);
  });
  const setTitleId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeTitleId(id);
  });
  const setDescriptionId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeDescriptionId(id);
  });
  const [uncontrolled, setUncontrolled] = createSignal<boolean>(untrack(() => props.defaultOpen ?? false));
  const [popup, setPopupSignal] = createSignal<HTMLDialogElement | undefined>(undefined);
  const [titleId, writeTitleId] = createSignal<string | undefined>(undefined);
  const [descriptionId, writeDescriptionId] = createSignal<string | undefined>(undefined);
  const isOpen = createMemo(() => props.open ?? uncontrolled());
  const isModal = createMemo(() => props.modal ?? true);
  const popupId = createId("dialog");
  const setPopup = createRef(writePopup);
  // A modal dialog also locks the page's scroll, until it has animated out.
  const [built, present] = createNativeDialog(popup, isOpen, isModal, requestClose);
  // Content that loads or fails inside the open dialog replaces what had focus: focus stays in the dialog.
  createKeptFocus(popup, isOpen);
  return (
    <DialogProvider
      value={createMemo(() => ({
        open: isOpen(),
        mounted: mounted,
        modal: isModal(),
        role: props.role ?? "dialog",
        popupId: popupId,
        titleId: titleId(),
        descriptionId: descriptionId(),
        setOpen: setOpen,
        setPopup: setPopup,
        setTitleId: setTitleId,
        setDescriptionId: setDescriptionId,
      }))}
    >
      {<>{props.children}</>}
    </DialogProvider>
  );
}

export function dialogTrigger(c: Accessor<DialogContext>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().setOpen(!c().open);
  });
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-haspopup": "dialog",
    "aria-expanded": c().open ? "true" : "false",
    "aria-controls": c().popupId,
    "data-popup-open": c().open ? "" : undefined,
    onClick: press,
  }));
}

export function DialogTrigger(props: ButtonProps) {
  const c = useContext(dialog);
  const own = dialogTrigger(c);
  const merged = createMemo(() => mergeProps(own(), props));
  return <button {...merged()}>{props.children}</button>;
}

// Spread on a <dialog>. A <dialog> already has the dialog role; only "alertdialog" is written.
export function dialogPopup(c: Accessor<DialogContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    id: c().popupId,
    role: c().role === "alertdialog" ? "alertdialog" : undefined,
    "aria-labelledby": c().titleId,
    "aria-describedby": c().descriptionId,
    ref: c().setPopup,
  }));
}

export function DialogPopup(props: DialogElementProps) {
  const c = useContext(dialog);
  const own = dialogPopup(c);
  const merged = createMemo(() => mergeProps(own(), props));
  return (
    <dialog {...merged()}>
      <Show when={c().mounted()}>
        <Loading fallback={null}>{props.children}</Loading>
      </Show>
    </dialog>
  );
}

export function DialogTitle(props: HeadingProps) {
  const c = useContext(dialog);
  const id = createId("dialog-title");
  const merged = createMemo(() => mergeProps({ id: id }, props));
  watch(
    () => [],
    () => {
      c().setTitleId(id);
      return () => {
        c().setTitleId(undefined);
      };
    },
  );
  return <h2 {...merged()}>{props.children}</h2>;
}

export function DialogDescription(props: ParagraphProps) {
  const c = useContext(dialog);
  const id = createId("dialog-description");
  const merged = createMemo(() => mergeProps({ id: id }, props));
  watch(
    () => [],
    () => {
      c().setDescriptionId(id);
      return () => {
        c().setDescriptionId(undefined);
      };
    },
  );
  return <p {...merged()}>{props.children}</p>;
}

export function dialogClose(c: Accessor<DialogContext>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().setOpen(false);
  });
  return createMemo<PartProps>(() => ({ type: "button", onClick: press }));
}

export function DialogClose(props: ButtonProps) {
  const c = useContext(dialog);
  const own = dialogClose(c);
  const merged = createMemo(() => mergeProps(own(), props));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const DialogProvider = dialog;
