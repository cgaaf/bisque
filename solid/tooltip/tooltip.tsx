// Generated from src/tooltip/tooltip.rx: change that.

// A tooltip on the native `popover` attribute. The browser provides the top layer and the placement against the
// trigger with CSS anchor positioning (opened with `showPopover({ source: trigger })`, so the trigger is its
// anchor). It is `popover="manual"`: hover-triggered popovers (`interestfor`, `popover="hint"`) aren't shipped in
// every engine yet, so this family keeps the hover intent, the delay group, and closing on Escape and on a press
// outside, which the browser does only for `popover="auto"`. There is no Portal or Positioner part: the
// popup is the positioned element, styled with `:popover-open` and `@starting-style`.
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  latest,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import {
  createHoverGroup,
  createHoverIntent,
  createManualDismiss,
  createTriggerGroup,
} from "../../src/internal/impl/overlay.ts";
import {
  createPopoverState,
  popoverPopupProps,
  popoverArrowProps,
  type PopoverState,
} from "../internal/popover.tsx";
import { type DivProps, type ButtonProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

type HoverGroup = import("../../src/internal/impl/overlay.ts").HoverGroup;

// What a TooltipProvider shares with the tooltips beneath it. Without one, each tooltip uses its own delays and
// waits every time.
export type TooltipProviderContext = {
  delay: number | undefined;
  closeDelay: number | undefined;
  group: HoverGroup | undefined;
};

export const tooltipProvider = createContext<Accessor<TooltipProviderContext>>(() => ({
  delay: undefined,
  closeDelay: undefined,
  group: undefined,
}));

export type TooltipProviderProps = {
  // How long the pointer rests on a trigger before its tooltip opens, in ms. A trigger's own `delay` wins.
  delay?: number;
  // How long after the pointer leaves before a tooltip closes, in ms. A trigger's own `closeDelay` wins.
  closeDelay?: number;
  // After a tooltip closes, another opens at once if hovered within this many ms. Default: 400.
  timeout?: number;
  children?: JSX.Element;
};

// Groups tooltips: once one has opened, moving to another opens it without the delay, and closes the first.
export function TooltipProvider(props: TooltipProviderProps) {
  const group = createHoverGroup(createMemo(() => latest(() => props.timeout) ?? 400));
  return (
    <TooltipProviderProvider
      value={createMemo(() => ({
        delay: latest(() => props.delay),
        closeDelay: latest(() => props.closeDelay),
        group: group,
      }))}
    >
      {<>{props.children}</>}
    </TooltipProviderProvider>
  );
}

export type TooltipContext = PopoverState & {
  disabled: boolean;
  hoverablePopup: boolean;
};

export const tooltip = createContext<Accessor<TooltipContext>>();

export type TooltipRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // A disabled tooltip doesn't open, and closes if it was open. Default: false.
  disabled?: boolean;
  // Whether the tooltip closes as soon as the pointer leaves the trigger, instead of letting it move onto the
  // popup. Default: false.
  disableHoverablePopup?: boolean;
  children?: JSX.Element;
};

export function TooltipRoot(props: TooltipRootProps) {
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
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  createManualDismiss(state, dismiss);
  watch(
    () => [isDisabled()] as const,
    ([$0]) => {
      if ($0 && state().open) {
        state().setOpen(false);
      }
    },
  );
  return (
    <TooltipContextProvider
      value={createMemo(() => ({
        ...state(),
        disabled: isDisabled(),
        hoverablePopup: !(latest(() => props.disableHoverablePopup) ?? false),
      }))}
    >
      {<>{props.children}</>}
    </TooltipContextProvider>
  );
}

export type TooltipTriggerProps = {
  // How long the pointer rests on the trigger before the tooltip opens, in ms. Default: the provider's, else 600.
  delay?: number;
  // How long after the pointer leaves before it closes, in ms. Default: the provider's, else 0.
  closeDelay?: number;
  // Whether pressing the trigger closes the tooltip. Default: true.
  closeOnClick?: boolean;
} & ButtonProps;

type TooltipTiming = { delay?: number; closeDelay?: number; closeOnClick?: boolean };

function createTooltipIntent(
  c: Accessor<TooltipContext>,
  provider: Accessor<TooltipProviderContext>,
  props: Accessor<TooltipTiming>,
): Accessor<undefined> {
  const change = action(function* (
    next: boolean,
    reason: "hover" | "focus" | "press" | "group",
  ): Generator<unknown, void, any> {
    c().setOpen(next);
  });
  createHoverIntent(
    c,
    () => !c().disabled,
    () => ({
      openDelay: props().delay ?? provider().delay ?? 600,
      closeDelay: props().closeDelay ?? provider().closeDelay ?? 0,
      hoverablePopup: c().hoverablePopup,
      focus: true,
      focusDelay: 0,
      closeOnPress: props().closeOnClick ?? true,
      group: provider().group,
    }),
    change,
  );
  return () => undefined;
}

// Opens the tooltip on hover (after the delay) and on keyboard focus; closes it on leave, blur and press. It has
// no `popovertarget`: a press must not open a tooltip. Spread on any focusable element.
export function tooltipTrigger(
  c: Accessor<TooltipContext>,
  provider: Accessor<TooltipProviderContext>,
  props: Accessor<TooltipTiming>,
): Accessor<PartProps> {
  createTooltipIntent(c, provider, props);
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-describedby": c().open ? c().popupId : undefined,
    "data-popup-open": c().open ? "" : undefined,
    ref: c().setTrigger,
  }));
}

export function TooltipTrigger(props: TooltipTriggerProps) {
  const c = useContext(tooltip);
  const provider = useContext(tooltipProvider);
  const own = tooltipTrigger(c, provider, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["delay", "closeDelay", "closeOnClick"])),
  );
  return <button {...merged()}>{props.children}</button>;
}

export type TooltipTriggerGroupProps = {
  // Called with the value of the trigger that is reached, before the tooltip opens: what it is to show.
  onValueChange?: (value: string) => void;
  // As a TooltipTrigger's.
  delay?: number;
  closeDelay?: number;
  closeOnClick?: boolean;
} & DivProps;

// Spread on the element that holds the triggers.
export function tooltipTriggerGroup(
  c: Accessor<TooltipContext>,
  provider: Accessor<TooltipProviderContext>,
  props: Accessor<TooltipTiming & { onValueChange?: (value: string) => void }>,
): Accessor<PartProps> {
  const change = action(function* (value: string): Generator<unknown, void, any> {
    if (props().onValueChange) {
      props().onValueChange!(value);
    }
  });
  createTooltipIntent(c, provider, props);
  const setArea = createTriggerGroup(c, "hover", "data-tooltip-value", change);
  return createMemo<PartProps>(() => ({ ref: setArea }));
}

// One tooltip for any number of triggers: this holds them, each a plain focusable element with
// `{...tooltipGroupTrigger(value)}`, in place of a TooltipRoot and a TooltipTrigger for each.
export function TooltipTriggerGroup(props: TooltipTriggerGroupProps) {
  const c = useContext(tooltip);
  const provider = useContext(tooltipProvider);
  const own = tooltipTriggerGroup(c, provider, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["onValueChange", "delay", "closeDelay", "closeOnClick"])),
  );
  return <div {...merged()}>{props.children}</div>;
}

// The attributes of a trigger in a TooltipTriggerGroup. The group adds `aria-describedby` and `data-popup-open` to the
// one whose tooltip is open.
export function tooltipGroupTrigger(value: string): PartProps {
  return { "data-tooltip-value": value };
}

export type TooltipPopupProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "top".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "center".
  align?: "start" | "center" | "end";
  // Gap between trigger and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

export function tooltipPopup(
  c: Accessor<TooltipContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const base = popoverPopupProps(c, "manual", place, () => "top", "center");
  return createMemo<PartProps>(() => ({ ...base(), role: "tooltip" }));
}

export function TooltipPopup(props: TooltipPopupProps) {
  const c = useContext(tooltip);
  const own = tooltipPopup(c, () => props);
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
export function tooltipArrow(c: Accessor<TooltipContext>): Accessor<PartProps> {
  const base = popoverArrowProps(c);
  return base;
}

export function TooltipArrow(props: DivProps) {
  const c = useContext(tooltip);
  const own = tooltipArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const TooltipProviderProvider = tooltipProvider;
const TooltipContextProvider = tooltip;
