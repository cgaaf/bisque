// Generated from src/preview-card/preview-card.rx: change that.

// A card that previews what a link points to, shown while the link is hovered or focused. It is supplementary:
// the link works without it, so the popup takes no role and focus never moves into it on its own.
//
// The card is a `popover="manual"` element opened with `showPopover({ source: link })`: the browser provides the
// top layer and the placement against the link with CSS anchor positioning. Hover-triggered popovers
// (`interestfor`, `popover="hint"`) aren't shipped in every engine yet, so this family keeps the hover intent and
// closes on Escape and on a press outside itself. There is no Portal or Positioner part: the popup is the
// positioned element, styled with `:popover-open` and `@starting-style`.
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import { createKeptFocus } from "../internal/dom.ts";
import { createHoverIntent, createManualDismiss } from "../../src/internal/impl/overlay.ts";
import {
  createPopoverState,
  popoverPopupProps,
  popoverArrowProps,
  type PopoverState,
} from "../internal/popover.tsx";
import { type DivProps, type AnchorProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type PreviewCardContext = PopoverState;

export const previewCard = createContext<Accessor<PreviewCardContext>>();

export type PreviewCardRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
};

export function PreviewCardRoot(props: PreviewCardRootProps) {
  // The app's handler is called in a change of its own (`onFlush`): one that writes what a loading question reads,
  // or that awaits, would otherwise hold this change, and the popup would wait for the answer (or be hidden again
  // to match the held state after the browser showed it).
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const dismiss = action(function* (reason: "escape-key" | "outside-press"): Generator<unknown, void, any> {
    state().setOpen(false);
  });
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  createManualDismiss(state, dismiss);
  // A card whose content loads or fails replaces what had focus (a link in it): focus stays in the card.
  createKeptFocus(
    createMemo(() => state().popup),
    createMemo(() => state().open),
  );
  return <PreviewCardProvider value={state}>{<>{props.children}</>}</PreviewCardProvider>;
}

export type PreviewCardTriggerProps = {
  // How long the pointer rests on the link (or focus stays on it) before the card opens, in ms. Default: 600.
  delay?: number;
  // How long after the pointer leaves the link and the card before it closes, in ms. Default: 300.
  closeDelay?: number;
} & AnchorProps;

// Spread on the link the card previews. It opens the card on hover and keyboard focus, after the delay.
export function previewCardTrigger(
  c: Accessor<PreviewCardContext>,
  props: Accessor<{ delay?: number; closeDelay?: number }>,
): Accessor<PartProps> {
  const change = action(function* (
    next: boolean,
    reason: "hover" | "focus" | "press" | "group",
  ): Generator<unknown, void, any> {
    c().setOpen(next);
  });
  createHoverIntent(
    c,
    () => true,
    () => ({
      openDelay: props().delay ?? 600,
      closeDelay: props().closeDelay ?? 300,
      hoverablePopup: true,
      focus: true,
      focusDelay: props().delay ?? 600,
      closeOnPress: false,
      group: undefined,
    }),
    change,
  );
  return createMemo<PartProps>(() => ({ "data-popup-open": c().open ? "" : undefined, ref: c().setTrigger }));
}

export function PreviewCardTrigger(props: PreviewCardTriggerProps) {
  const c = useContext(previewCard);
  const own = previewCardTrigger(c, () => props);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["delay", "closeDelay"])));
  return <a {...merged()}>{props.children}</a>;
}

export type PreviewCardPopupProps = {
  // Which side of the link it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the link it lines up with. Default: "center".
  align?: "start" | "center" | "end";
  // Gap between link and card, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

export function previewCardPopup(
  c: Accessor<PreviewCardContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const base = popoverPopupProps(c, "manual", place, () => "bottom", "center");
  return base;
}

export function PreviewCardPopup(props: PreviewCardPopupProps) {
  const c = useContext(previewCard);
  const own = previewCardPopup(c, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return (
    <div {...merged()}>
      <Show when={c().mounted()}>
        <Loading fallback={null}>{props.children}</Loading>
      </Show>
    </div>
  );
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function previewCardArrow(c: Accessor<PreviewCardContext>): Accessor<PartProps> {
  const base = popoverArrowProps(c);
  return base;
}

export function PreviewCardArrow(props: DivProps) {
  const c = useContext(previewCard);
  const own = previewCardArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const PreviewCardProvider = previewCard;
