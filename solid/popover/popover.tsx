// Generated from src/popover/popover.rx: change that.

// A popover on the native `popover` attribute. The browser provides the top layer, closing on Escape and on a
// press outside, focus order (the popup follows its trigger), and the placement against the trigger with CSS
// anchor positioning. This family adds the open state and ARIA labelling. There is no Portal, Positioner or
// Backdrop part: the popup is the positioned element, styled with `:popover-open`, `::backdrop` and
// `@starting-style`. For a modal popup that traps focus, use Dialog.
//
// With `openOnHover` on the trigger it also opens when the pointer rests on the trigger, and closes when the
// pointer leaves both trigger and popup. No engine-wide native hover trigger exists yet (`interestfor`), so that
// part is the library's hover intent (../internal/overlay.js).
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId } from "../../src/internal/impl/props.ts";
import { createHoverIntent, createTriggerGroup } from "../../src/internal/impl/overlay.ts";
import { createKeptFocus } from "../internal/dom.ts";
import {
  createPopoverState,
  popoverTriggerProps,
  popoverPopupProps,
  popoverArrowProps,
  type PopoverState,
} from "../internal/popover.tsx";
import {
  type DivProps,
  type ButtonProps,
  type HeadingProps,
  type ParagraphProps,
  type PartProps,
  type PlacementProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type PopoverContext = PopoverState & {
  titleId: string | undefined;
  descriptionId: string | undefined;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
};

export const popover = createContext<Accessor<PopoverContext>>();

export type PopoverRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  // Called after the browser or a part opened or closed it. A press outside and Escape can't be refused: a
  // controlled popover that keeps `open` true is shown again.
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
};

export function PopoverRoot(props: PopoverRootProps) {
  // The app's handler is called in a change of its own (`onFlush`): one that writes what a loading question reads,
  // or that awaits, would otherwise hold the popover's own change, and the browser's open popover would be hidden
  // again to match the held state.
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const setTitleId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeTitleId(id);
  });
  const setDescriptionId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeDescriptionId(id);
  });
  const [titleId, writeTitleId] = createSignal<string | undefined>(undefined);
  const [descriptionId, writeDescriptionId] = createSignal<string | undefined>(undefined);
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  // Content that loads or fails inside the open popup replaces what had focus: focus stays in the popup.
  createKeptFocus(
    createMemo(() => state().popup),
    createMemo(() => state().open),
  );
  return (
    <PopoverProvider
      value={createMemo(() => ({
        ...state(),
        titleId: titleId(),
        descriptionId: descriptionId(),
        setTitleId: setTitleId,
        setDescriptionId: setDescriptionId,
      }))}
    >
      {<>{props.children}</>}
    </PopoverProvider>
  );
}

export type PopoverTriggerProps = {
  // Whether resting the pointer on the trigger also opens the popover. A press still toggles it. Default: false.
  openOnHover?: boolean;
  // With `openOnHover`: how long the pointer rests on the trigger before it opens, in ms. Default: 300.
  delay?: number;
  // With `openOnHover`: how long after the pointer leaves trigger and popup before it closes, in ms. Default: 0.
  closeDelay?: number;
} & ButtonProps;

// Spread on a <button>: the browser's `popovertarget` does the opening and closing on a press. With
// `openOnHover`, hovering opens it too; leaving closes only what hover opened, and a press while hover has it
// open keeps it open instead of toggling it shut.
export function popoverTrigger(
  c: Accessor<PopoverContext>,
  props: Accessor<{ openOnHover?: boolean; delay?: number; closeDelay?: number }>,
): Accessor<PartProps> {
  const change = action(function* (
    next: boolean,
    reason: "hover" | "focus" | "press" | "group",
  ): Generator<unknown, void, any> {
    c().setOpen(next);
  });
  createHoverIntent(
    c,
    () => latest(() => props().openOnHover) ?? false,
    () => ({
      openDelay: props().delay ?? 300,
      closeDelay: props().closeDelay ?? 0,
      hoverablePopup: true,
      focus: false,
      focusDelay: 0,
      closeOnPress: false,
      group: undefined,
      stickOnPress: true,
    }),
    change,
  );
  const base = popoverTriggerProps(c);
  return createMemo<PartProps>(() => ({ ...base(), "aria-haspopup": "dialog" }));
}

export function PopoverTrigger(props: PopoverTriggerProps) {
  const c = useContext(popover);
  const own = popoverTrigger(c, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["openOnHover", "delay", "closeDelay"])),
  );
  return <button {...merged()}>{props.children}</button>;
}

export type PopoverTriggerGroupProps = {
  // Called with the value of the trigger that is pressed, before the popup opens: what the popup is to show.
  onValueChange?: (value: string) => void;
} & DivProps;

// Spread on the element that holds the triggers.
export function popoverTriggerGroup(
  c: Accessor<PopoverContext>,
  props: Accessor<{ onValueChange?: (value: string) => void }>,
): Accessor<PartProps> {
  const change = action(function* (value: string): Generator<unknown, void, any> {
    if (props().onValueChange) {
      props().onValueChange!(value);
    }
  });
  const setArea = createTriggerGroup(c, "press", "data-popover-value", change);
  return createMemo<PartProps>(() => ({ ref: setArea }));
}

// One popup for any number of triggers, such as every event of a month: this holds them, each a plain button with
// `{...popoverGroupTrigger(value)}`, in place of a PopoverRoot and a PopoverTrigger for each.
export function PopoverTriggerGroup(props: PopoverTriggerGroupProps) {
  const c = useContext(popover);
  const own = popoverTriggerGroup(c, () => props);
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["onValueChange"])));
  return <div {...merged()}>{props.children}</div>;
}

// The attributes of a button in a PopoverTriggerGroup. The group adds `data-popup-open` to the one whose popup is open.
export function popoverGroupTrigger(value: string): PartProps {
  return { type: "button", "aria-haspopup": "dialog", "aria-expanded": "false", "data-popover-value": value };
}

export type PopoverPopupProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "center".
  align?: "start" | "center" | "end";
  // Gap between trigger and popup, in pixels. Default: 0.
  sideOffset?: number;
  alignOffset?: number;
} & DivProps;

export function popoverPopup(
  c: Accessor<PopoverContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const base = popoverPopupProps(c, "auto", place, () => "bottom", "center");
  // Each read of the context is an equation of its own: the context is rebuilt whenever the popup opens or closes,
  // and this object, reading it directly, was rebuilt with it, new but equal each time (UNSTABLE_MEMO_OUTPUT once a
  // controlled popover had opened and closed twice).
  const titleId = createMemo(() => c().titleId);
  const descriptionId = createMemo(() => c().descriptionId);
  return createMemo<PartProps>(() => ({
    ...base(),
    role: "dialog",
    "aria-labelledby": titleId(),
    "aria-describedby": descriptionId(),
  }));
}

export function PopoverPopup(props: PopoverPopupProps) {
  const c = useContext(popover);
  const own = popoverPopup(c, () => props);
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

export function PopoverTitle(props: HeadingProps) {
  const c = useContext(popover);
  const id = createId("popover-title");
  const merged = createMemo(() => latest(() => mergeProps({ id: id }, props)));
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

export function PopoverDescription(props: ParagraphProps) {
  const c = useContext(popover);
  const id = createId("popover-description");
  const merged = createMemo(() => latest(() => mergeProps({ id: id }, props)));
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

export function popoverClose(c: Accessor<PopoverContext>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().setOpen(false);
  });
  return createMemo<PartProps>(() => ({ type: "button", onClick: press }));
}

export function PopoverClose(props: ButtonProps) {
  const c = useContext(popover);
  const own = popoverClose(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function popoverArrow(c: Accessor<PopoverContext>): Accessor<PartProps> {
  const base = popoverArrowProps(c);
  return base;
}

export function PopoverArrow(props: DivProps) {
  const c = useContext(popover);
  const own = popoverArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const PopoverProvider = popover;
