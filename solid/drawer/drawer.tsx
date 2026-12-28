// Generated from src/drawer/drawer.rx: change that.

// A panel that slides in from an edge of the screen and can be swiped back out. It is Dialog underneath
// (../dialog/dialog.rx): the popup is a native <dialog>, so the browser provides the top layer, the inert page,
// focus moving in and back, Escape and the ::backdrop. This family adds swipe to dismiss along `swipeDirection`.
//
// There is no Portal, Backdrop or Viewport part. Position the <dialog> itself against its edge, and style the
// backdrop with `::backdrop`, which inherits the popup's custom properties: `--drawer-swipe-progress` reaches it,
// and `[data-swiping]::backdrop` matches while it is dragged. A custom part reads both contexts: `dialog` (and the
// `dialog*` props functions) from ../dialog/dialog.rx, and `drawer` from here.
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import {
  DialogRoot,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogClose,
  dialog,
  dialogPopup,
  type DialogContext,
} from "../dialog/dialog.tsx";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import { createSwipe } from "../../src/internal/impl/swipe.ts";
import {
  type ButtonProps,
  type DialogElementProps,
  type DivProps,
  type HeadingProps,
  type ParagraphProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type DrawerSwipeDirection = "up" | "down" | "left" | "right";

export type DrawerContext = {
  // The edge it is swiped out through.
  swipeDirection: DrawerSwipeDirection;
  swiping: boolean;
  // True when the last close came from a swipe, until it opens again.
  swipeDismissed: boolean;
  // How far the popup has been dragged, in px.
  movementX: number;
  movementY: number;
  // The drag towards `swipeDirection` as a fraction of the popup's size, 0 to 1.
  progress: number;
  setPopup: (element: HTMLElement) => void;
};

export const drawer = createContext<Accessor<DrawerContext>>();

export type DrawerRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Where a swipe dismisses it: the edge it slides out through. Default: "down".
  swipeDirection?: DrawerSwipeDirection;
  // How far a swipe must travel to dismiss, in px. Default: half the popup's size along the direction. A fast
  // flick (0.5 px/ms) dismisses whatever the distance.
  swipeThreshold?: number;
  // As DialogRoot's. Default: true.
  modal?: boolean;
  // As DialogRoot's: whether Escape and a press outside close it. Default: true.
  dismissible?: boolean;
  // As DialogRoot's: whether a press outside is ignored. Default: false.
  disablePointerDismissal?: boolean;
  children?: JSX.Element;
};

export function DrawerRoot(props: DrawerRootProps) {
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next === isOpen()) {
      return;
    }
    setUncontrolled(next);
    if (next) {
      setSwipeDismissed(false);
    }
    // In a change of its own, as DialogRoot does: a handler that loads or awaits would otherwise hold the drawer.
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const swiped = action(function* (towards: DrawerSwipeDirection): Generator<unknown, void, any> {
    setSwipeDismissed(true);
    setOpen(false);
  });
  const writePopup = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setPopupSignal(element);
  });
  const [uncontrolled, setUncontrolled] = createSignal<boolean>(untrack(() => props.defaultOpen ?? false));
  const [popup, setPopupSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [swipeDismissed, setSwipeDismissed] = createSignal<boolean>(false);
  const isOpen = createMemo(() => props.open ?? uncontrolled());
  const direction = createMemo(() => props.swipeDirection ?? "down");
  const setPopup = createRef(writePopup);
  // Mouse presses in DrawerContent don't start a swipe, so its text can be selected; touch still swipes.
  const swipe = createSwipe(
    popup,
    createMemo(() => ({
      enabled: isOpen(),
      directions: [direction()],
      threshold: props.swipeThreshold ?? 0,
      velocity: 0.5,
      textSelector: "[data-drawer-content]",
    })),
    swiped,
  );
  return (
    <DrawerProvider
      value={createMemo(() => ({
        swipeDirection: direction(),
        swiping: swipe.swiping,
        swipeDismissed: swipeDismissed(),
        movementX: swipe.x,
        movementY: swipe.y,
        progress: swipe.progress,
        setPopup: setPopup,
      }))}
    >
      <DialogRoot
        open={isOpen()}
        onOpenChange={setOpen}
        modal={props.modal}
        dismissible={props.dismissible}
        disablePointerDismissal={props.disablePointerDismissal}
      >
        {props.children}
      </DialogRoot>
    </DrawerProvider>
  );
}

export function DrawerTrigger(props: ButtonProps) {
  const rest = omit(props, "children");
  return <DialogTrigger {...rest}>{props.children}</DialogTrigger>;
}

// Spread on a <dialog>: Dialog's popup, plus `data-swipe-direction`, `data-swiping`, `data-swipe-dismiss` and the
// `--drawer-swipe-movement-x`/`-y` and `--drawer-swipe-progress` variables (which its ::backdrop inherits). A
// stylesheet translates it by the movement; below the threshold the movement returns to 0 and it snaps back.
// It closes after its exit animation, under `[data-ending-style]`, from wherever it was let go.
export function drawerPopup(c: Accessor<DialogContext>, d: Accessor<DrawerContext>): Accessor<PartProps> {
  const base = dialogPopup(c);
  return createMemo<PartProps>(() =>
    mergeProps(base(), {
      ref: d().setPopup,
      "data-swipe-direction": d().swipeDirection,
      "data-swiping": d().swiping ? "" : undefined,
      "data-swipe-dismiss": d().swipeDismissed ? "" : undefined,
      style: {
        "--drawer-swipe-movement-x": `${d().movementX}px`,
        "--drawer-swipe-movement-y": `${d().movementY}px`,
        "--drawer-swipe-progress": `${d().progress}`,
      },
    }),
  );
}

export function DrawerPopup(props: DialogElementProps) {
  const c = useContext(dialog);
  const d = useContext(drawer);
  const own = drawerPopup(c, d);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <dialog {...merged()}>
      <Show when={c().mounted()}>
        <Loading fallback={null}>{props.children}</Loading>
      </Show>
    </dialog>
  );
}

// Holds the drawer's content. A mouse press inside it selects text instead of starting a swipe.
export function DrawerContent(props: DivProps) {
  const merged = createMemo(() => latest(() => mergeProps({ "data-drawer-content": "" }, props)));
  return <div {...merged()}>{props.children}</div>;
}

export function DrawerTitle(props: HeadingProps) {
  const rest = omit(props, "children");
  return <DialogTitle {...rest}>{props.children}</DialogTitle>;
}

export function DrawerDescription(props: ParagraphProps) {
  const rest = omit(props, "children");
  return <DialogDescription {...rest}>{props.children}</DialogDescription>;
}

export function DrawerClose(props: ButtonProps) {
  const rest = omit(props, "children");
  return <DialogClose {...rest}>{props.children}</DialogClose>;
}

// A context is its own provider. These are names JSX takes for a component.
const DrawerProvider = drawer;
