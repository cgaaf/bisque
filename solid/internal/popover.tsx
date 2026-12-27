// Generated from src/internal/popover.rx: change that.

// What every anchored popup shares (popover, menu, select, tooltip): open state that may be controlled, the
// trigger and popup elements, and a native `popover` element kept in step with that state. The browser provides
// the top layer, light dismiss, Escape and the placement against the trigger (../internal/native.js).
import { action, createMemo, createSignal, onFlush, type Accessor } from "solid-js";
import { createId, createRef } from "../../src/internal/impl/props.ts";
import {
  createNativePopover,
  createPlacement,
  createPopupProps,
  arrowStyle,
} from "../../src/internal/impl/native.ts";
import { type PartProps, type Placement, type PlacementProps } from "../types.tsx";

export type PopoverState = {
  open: boolean;
  // Whether it has ever been open: a popup renders its content from its first opening on. A function, so that this
  // object isn't rebuilt when it changes.
  mounted: () => boolean;
  popupId: string;
  trigger: HTMLElement | undefined;
  popup: HTMLElement | undefined;
  // Where the browser put the open popup: the side of the trigger it is on after any flip, and the point of its
  // edge nearest the trigger's centre (for the arrow). Undefined until it first opens, or while it covers the
  // trigger; a close keeps the last one, so the arrow stays put while the popup animates out.
  placement: Placement | undefined;
  setOpen: (open: boolean) => void;
  setTrigger: (element: HTMLElement) => void;
  setPopup: (element: HTMLElement) => void;
};

// `controlled` is the `open` prop (undefined when the consumer leaves it out), `initial` the `defaultOpen` one.
export function createPopoverState(
  controlled: Accessor<boolean | undefined>,
  initial: boolean,
  onOpenChange: Accessor<((open: boolean) => void) | undefined>,
): Accessor<PopoverState> {
  function mounted(): boolean {
    return built();
  }
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next === isOpen()) {
      return;
    }
    setUncontrolled(next);
    // Ahead of the handler's own `onFlush`: it may reach for something in the popup.
    if (next) {
      onFlush(() => {
        present();
      });
    }
    if (onOpenChange()) {
      onOpenChange()!(next);
    }
  });
  const writeTrigger = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setTriggerSignal(element);
  });
  const writePopup = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setPopupSignal(element);
  });
  const [uncontrolled, setUncontrolled] = createSignal<boolean>(initial);
  const [trigger, setTriggerSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [popup, setPopupSignal] = createSignal<HTMLElement | undefined>(undefined);
  const isOpen = createMemo(() => controlled() ?? uncontrolled());
  const popupId = createId("popup");
  const setTrigger = createRef(writeTrigger);
  const setPopup = createRef(writePopup);
  const [built, present] = createNativePopover(popup, isOpen, trigger, setOpen);
  const placed = createPlacement(popup, trigger, isOpen);
  return createMemo<PopoverState>(() => ({
    open: isOpen(),
    mounted: mounted,
    popupId: popupId,
    trigger: trigger(),
    popup: popup(),
    placement: placed(),
    setOpen: setOpen,
    setTrigger: setTrigger,
    setPopup: setPopup,
  }));
}

// For the <button> that opens the popup. `popovertarget` makes the browser toggle it, anchor it to this button
// and keep a press on the button from counting as a press outside. It only works on a button element.
export function popoverTriggerProps(p: Accessor<PopoverState>): Accessor<PartProps> {
  // Each read of the state is an equation of its own: the state object is rebuilt whenever the popup opens or
  // closes, and a props object that read it directly was rebuilt with it, new but equal each time
  // (UNSTABLE_MEMO_OUTPUT). An equation whose value didn't change stops that here.
  const popupId = createMemo(() => p().popupId);
  const isOpen = createMemo(() => p().open);
  const setTrigger = createMemo(() => p().setTrigger);
  return createMemo<PartProps>(() => ({
    type: "button",
    popovertarget: popupId(),
    "aria-expanded": isOpen() ? "true" : "false",
    "aria-controls": popupId(),
    "data-popup-open": isOpen() ? "" : undefined,
    ref: setTrigger(),
  }));
}

type DefaultSide = () => "top" | "bottom" | "left" | "right";

// For the popup element. `mode` is "auto" (light dismiss and Escape close it) or "manual" (only the part does).
// `place` is the part's props: where the consumer wants it, with `side` and `align` for what they leave out.
// Style it with `:popover-open`, `::backdrop` and `@starting-style`. `data-side` is the side it is on: the one
// asked for until it first opens, then the one the browser placed it on, kept after it closes.
export function popoverPopupProps(
  p: Accessor<PopoverState>,
  mode: "auto" | "manual",
  place: Accessor<PlacementProps>,
  side: DefaultSide,
  align: "start" | "center" | "end",
): Accessor<PartProps> {
  const own = createPopupProps(p, mode, place, side, align);
  return own;
}

// For an arrow element inside the popup: it sits on the popup's edge that faces the trigger, centred on the
// trigger, and follows the popup when the browser flips it. `data-side` is the popup's side, for rotating it.
export function popoverArrowProps(p: Accessor<PopoverState>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-side": p().placement?.side,
    style: arrowStyle(p().placement),
  }));
}
