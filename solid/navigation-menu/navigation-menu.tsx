// Generated from src/navigation-menu/navigation-menu.rx: change that.

// Site navigation: a list of links and of triggers that each open a panel of content. Each item's Content is a
// `popover="auto"` element declared beside its trigger and placed against it with CSS anchor positioning. The
// browser provides the top layer, closing on Escape and on a press outside, one open at a time (showing one
// content closes the other), and the Tab order: the content follows its trigger in the document, so Tab moves
// from an open trigger into its content and on past it. This family adds the open item's value, hover intent,
// the list's arrow keys, focus moving into the content from the keyboard and back to the trigger when it
// closes, closing when focus leaves, and ARIA.
//
// There is no Portal, Positioner, Popup, Viewport or Backdrop part: content stays where it is declared
// and is the positioned element, styled with `:popover-open` and `@starting-style`.
import {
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
import { mergeProps, mergePropsExcept, withoutHandlers, createId } from "../../src/internal/impl/props.ts";
import { createHoverIntent } from "../../src/internal/impl/overlay.ts";
import { createRovingFocus, staysInField } from "../internal/dom.ts";
import {
  activationDirection,
  containsTarget,
  focusFirstIn,
  createContentFocus,
} from "../../src/internal/impl/navigation-menu.ts";
import {
  createPopoverState,
  popoverPopupProps,
  popoverArrowProps,
  type PopoverState,
} from "../internal/popover.tsx";
import {
  type DivProps,
  type ButtonProps,
  type AnchorProps,
  type NavProps,
  type ListProps,
  type ListItemProps,
  type SpanProps,
  type PartProps,
  type PlacementProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type NavigationMenuOrientation = "horizontal" | "vertical";

export type NavigationMenuOpenReason = "hover" | "click" | "keyboard";

export type NavigationMenuDirection = "left" | "right" | "up" | "down" | undefined;

export type NavigationMenuContext = {
  // The value of the item whose content is shown; undefined while closed.
  value: string | undefined;
  orientation: NavigationMenuOrientation;
  openReason: NavigationMenuOpenReason;
  // Where the previously open item was, relative to the one now open.
  activationDirection: NavigationMenuDirection;
  // Whether focus moves into the content when it opens (it was opened from the keyboard).
  enter: boolean;
  delay: number;
  closeDelay: number;
  setValue: (
    value: string | undefined,
    reason: NavigationMenuOpenReason,
    trigger: HTMLElement | undefined,
  ) => void;
};

export const navigationMenu = createContext<Accessor<NavigationMenuContext>>();

export type NavigationMenuRootProps = {
  // The open item's value; `null` for closed. Leave it out to let the menu keep its own.
  value?: string | null;
  defaultValue?: string;
  // Called once per change, including when the browser closed the content (Escape, a press outside).
  onValueChange?: (value: string | null) => void;
  orientation?: NavigationMenuOrientation;
  // How long the pointer rests on a trigger before its content opens, in ms. Default: 50.
  delay?: number;
  // How long after the pointer leaves before the content closes, in ms. Default: 50.
  closeDelay?: number;
  children?: JSX.Element;
} & Omit<NavProps, "children">;

export function NavigationMenuRoot(props: NavigationMenuRootProps) {
  const setValue = action(function* (
    next: string | undefined,
    reason: NavigationMenuOpenReason,
    trigger: HTMLElement | undefined,
  ): Generator<unknown, void, any> {
    if (next === undefined) {
      setEnter(false);
      setDirection(undefined);
    } else {
      if (current() !== undefined && next !== current()) {
        setDirection(activationDirection(activeTrigger(), trigger, dir()));
      }
      if (next !== current()) {
        setEnter(reason === "keyboard");
      }
      setOpenReason(reason);
      if (trigger) {
        setActiveTrigger(trigger);
      }
    }
    if (next === current()) {
      return;
    }
    setUncontrolled(next);
    // The app's handler is called in a change of its own (`onFlush`): one that writes what a panel's loading
    // question reads, or that is an action awaiting a request, would otherwise hold the menu's own change, and the
    // browser's open popover would be hidden again to match the held state.
    if (props.onValueChange) {
      const report = props.onValueChange;
      const value = next ?? null;
      onFlush(() => {
        report(value);
      });
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(untrack(() => props.defaultValue));
  const [openReason, setOpenReason] = createSignal<NavigationMenuOpenReason>("click");
  const [enter, setEnter] = createSignal(false);
  const [direction, setDirection] = createSignal<NavigationMenuDirection>(undefined);
  const [activeTrigger, setActiveTrigger] = createSignal<HTMLElement | undefined>(undefined);
  const current = createMemo(() => (props.value === null ? undefined : (props.value ?? uncontrolled())));
  const dir = createMemo(() => props.orientation ?? "horizontal");
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ "data-orientation": dir() }, props, [
        "value",
        "defaultValue",
        "onValueChange",
        "orientation",
        "delay",
        "closeDelay",
      ]),
    ),
  );
  return (
    <NavigationMenuProvider
      value={createMemo(() => ({
        value: current(),
        orientation: dir(),
        openReason: openReason(),
        activationDirection: direction(),
        enter: enter(),
        delay: props.delay ?? 50,
        closeDelay: props.closeDelay ?? 50,
        setValue: setValue,
      }))}
    >
      <nav {...merged()}>{props.children}</nav>
    </NavigationMenuProvider>
  );
}

// The list of items. One Tab stop: the arrow keys along the orientation move between its triggers and links.
type ElementRef = (element: HTMLElement) => void;

export function navigationMenuList(
  nav: Accessor<NavigationMenuContext>,
  setElement: Accessor<ElementRef>,
): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({ "data-orientation": nav().orientation, ref: setElement() }));
}

export function NavigationMenuList(props: ListProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const nav = useContext(navigationMenu);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  createRovingFocus(
    element,
    createMemo(() => ({ orientation: nav().orientation, loop: false, tabStop: true, skips: staysInField })),
  );
  const own = navigationMenuList(nav, () => setElement);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <ul {...merged()}>{props.children}</ul>;
}

// An item's value and its content's popover: the trigger and the content read it.
export type NavigationMenuItemContext = PopoverState & {
  value: string;
  active: boolean;
};

export const navigationMenuItem = createContext<Accessor<NavigationMenuItemContext>>();

export type NavigationMenuItemProps = {
  // Identifies the item; the root's `value` names the open one. Default: a generated id.
  value?: string;
  children?: JSX.Element;
} & Omit<ListItemProps, "children" | "value">;

export function NavigationMenuItem(props: NavigationMenuItemProps) {
  // The browser closed this item's content (Escape, a press outside, focus elsewhere is the trigger's job).
  const changed = action(function* (next: boolean): Generator<unknown, void, any> {
    if (!next && nav().value === itemValue()) {
      nav().setValue(undefined, nav().openReason, undefined);
    }
  });
  const nav = useContext(navigationMenu);
  const generated = createId("navigation-menu-item");
  const itemValue = createMemo(() => latest(() => props.value) ?? generated);
  const active = createMemo(() => nav().value === itemValue());
  const state = createPopoverState(active, false, () => changed);
  createContentFocus(
    active,
    createMemo(() => nav().enter),
    createMemo(() => state().popup),
    createMemo(() => state().trigger),
  );
  const rest = omit(props, "value", "children");
  return (
    <NavigationMenuItemProvider
      value={createMemo(() => ({ ...state(), value: itemValue(), active: active() }))}
    >
      <li {...rest}>{props.children}</li>
    </NavigationMenuItemProvider>
  );
}

export type NavigationMenuTriggerProps = {
  disabled?: boolean;
} & ButtonProps;

// Opens its item's content: on hover after the root's delay (at once while another item is open), on click, and
// with ArrowDown (ArrowRight in a vertical menu), which also moves focus into it. Spread it on a <button>: its
// `popovertarget` keeps a press on it from counting as a press outside the content, and its click is prevented
// so the browser doesn't toggle the content itself.
export function navigationMenuTrigger(
  nav: Accessor<NavigationMenuContext>,
  item: Accessor<NavigationMenuItemContext>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const hoverChange = action(function* (
    next: boolean,
    reason: "hover" | "focus" | "press" | "group",
  ): Generator<unknown, void, any> {
    if (next) {
      nav().setValue(item().value, "hover", item().trigger);
    } else {
      if (nav().value === item().value) {
        nav().setValue(undefined, "hover", undefined);
      }
    }
  });
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
    if (disabled()) {
      return;
    }
    if (active() && nav().openReason === "hover") {
      nav().setValue(item().value, "click", item().trigger);
    } else {
      if (active()) {
        nav().setValue(undefined, "click", undefined);
      } else {
        nav().setValue(item().value, "click", item().trigger);
      }
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (disabled()) {
      return;
    }
    const openKey = nav().orientation === "vertical" ? "ArrowRight" : "ArrowDown";
    if (event.key === openKey) {
      event.preventDefault();
      if (active()) {
        focusFirstIn(item().popup);
      } else {
        nav().setValue(item().value, "keyboard", item().trigger);
      }
    }
  });
  const blur = action(function* (event: FocusEvent): Generator<unknown, void, any> {
    // Focus leaving for somewhere that is neither the content nor this trigger closes it.
    if (
      active() &&
      event.relatedTarget !== null &&
      !containsTarget([item().popup, item().trigger], event.relatedTarget)
    ) {
      nav().setValue(undefined, nav().openReason, undefined);
    }
  });
  const active = createMemo(() => item().active);
  // Once a click has opened it (or made a hover-open stick), leaving with the pointer no longer closes it.
  createHoverIntent(
    item,
    () => !disabled() && !(active() && nav().openReason === "click"),
    () => ({
      openDelay: nav().value !== undefined ? 0 : nav().delay,
      closeDelay: nav().closeDelay,
      hoverablePopup: true,
      focus: false,
      focusDelay: 0,
      closeOnPress: false,
      group: undefined,
    }),
    hoverChange,
  );
  return createMemo<PartProps>(() => ({
    type: "button",
    popovertarget: item().popupId,
    "aria-expanded": active() ? "true" : "false",
    "aria-controls": item().popupId,
    "data-popup-open": active() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    "aria-disabled": disabled() ? "true" : undefined,
    "data-focusable": "",
    "data-bisque-item": "",
    ref: item().setTrigger,
    onClick: press,
    onKeyDown: keyDown,
    onBlur: blur,
  }));
}

export function NavigationMenuTrigger(props: NavigationMenuTriggerProps) {
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const nav = useContext(navigationMenu);
  const item = useContext(navigationMenuItem);
  const own = navigationMenuTrigger(
    nav,
    item,
    createMemo(() => latest(() => disabled())),
  );
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), withoutHandlers(props, disabled()), ["disabled"])),
  );
  return <button {...merged()}>{props.children}</button>;
}

// Shows whether its item is open (a chevron, say), with `data-popup-open`. Hidden from assistive technology.
export function NavigationMenuIcon(props: SpanProps) {
  const item = useContext(navigationMenuItem);
  const merged = createMemo(() =>
    latest(() =>
      mergeProps({ "aria-hidden": "true", "data-popup-open": item().active ? "" : undefined }, props),
    ),
  );
  return <span {...merged()}>{props.children}</span>;
}

// Whether a part is inside some Content: a Link there is not one of the list's arrow-key stops. (Named apart
// from the `navigationMenuContent` props function: a context and a function can't share a name.)
export type NavigationMenuContentContext = {
  inside: boolean;
};

export const navigationMenuContentScope = createContext<Accessor<NavigationMenuContentContext>>(() => ({
  inside: false,
}));

export type NavigationMenuContentProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "bottom".
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "center".
  align?: "start" | "center" | "end";
  // Gap between trigger and content, in pixels. Default: 0.
  sideOffset?: number;
  // How far it is moved along the trigger's edge from its `align` position, in pixels. Default: 0.
  alignOffset?: number;
} & DivProps;

// The item's panel: declare it after the item's trigger. `data-activation-direction` says where the previously
// open item was ("left" or "right"; "up" or "down" when vertical) while it is open.
export function navigationMenuContent(
  nav: Accessor<NavigationMenuContext>,
  item: Accessor<NavigationMenuItemContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  const focusOut = action(function* (event: FocusEvent): Generator<unknown, void, any> {
    // Tab past its end, or focus moving anywhere else but its trigger, closes it.
    if (
      item().active &&
      event.relatedTarget !== null &&
      !containsTarget([item().popup, item().trigger], event.relatedTarget)
    ) {
      nav().setValue(undefined, nav().openReason, undefined);
    }
  });
  const base = popoverPopupProps(item, "auto", place, () => "bottom", "center");
  // Its own equation: the contexts are rebuilt on every open and close, and a props object that read them directly
  // was rebuilt with them, new but equal (UNSTABLE_MEMO_OUTPUT).
  const direction = createMemo(() => (item().active ? nav().activationDirection : undefined));
  return createMemo<PartProps>(() => ({
    ...base(),
    tabindex: "-1",
    "data-bisque-list": "",
    "data-activation-direction": direction(),
    onFocusOut: focusOut,
  }));
}

export function NavigationMenuContent(props: NavigationMenuContentProps) {
  const nav = useContext(navigationMenu);
  const item = useContext(navigationMenuItem);
  const own = navigationMenuContent(nav, item, () => props);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["side", "align", "sideOffset", "alignOffset"])),
  );
  return (
    <NavigationMenuContentScopeProvider value={createMemo(() => ({ inside: true }))}>
      <div {...merged()}>{props.children}</div>
    </NavigationMenuContentScopeProvider>
  );
}

export type NavigationMenuLinkProps = {
  // Whether the link is the current page: `aria-current="page"` and `data-active`. Default: false.
  active?: boolean;
  // Whether following the link closes the content. Default: false.
  closeOnClick?: boolean;
} & AnchorProps;

export function navigationMenuLink(
  nav: Accessor<NavigationMenuContext>,
  content: Accessor<NavigationMenuContentContext>,
  active: Accessor<boolean>,
  closeOnClick: Accessor<boolean>,
): Accessor<PartProps> {
  const click = action(function* (): Generator<unknown, void, any> {
    if (closeOnClick()) {
      nav().setValue(undefined, "click", undefined);
    }
  });
  return createMemo<PartProps>(() => ({
    "aria-current": active() ? "page" : undefined,
    "data-active": active() ? "" : undefined,
    "data-bisque-item": content().inside ? undefined : "",
    onClick: click,
  }));
}

export function NavigationMenuLink(props: NavigationMenuLinkProps) {
  const nav = useContext(navigationMenu);
  const content = useContext(navigationMenuContentScope);
  const own = navigationMenuLink(
    nav,
    content,
    createMemo(() => latest(() => (props.active === undefined ? false : props.active))),
    createMemo(() => latest(() => (props.closeOnClick === undefined ? false : props.closeOnClick))),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["active", "closeOnClick"])));
  return <a {...merged()}>{props.children}</a>;
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function navigationMenuArrow(c: Accessor<NavigationMenuItemContext>): Accessor<PartProps> {
  const base = popoverArrowProps(c);
  return base;
}

export function NavigationMenuArrow(props: DivProps) {
  const c = useContext(navigationMenuItem);
  const own = navigationMenuArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const NavigationMenuProvider = navigationMenu;
const NavigationMenuItemProvider = navigationMenuItem;
const NavigationMenuContentScopeProvider = navigationMenuContentScope;
