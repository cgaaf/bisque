// Generated from src/context-menu/context-menu.rx: change that.

// A menu that opens at the pointer: right-click (or the keyboard's context-menu key, Shift+F10, or a long press
// on touch) inside the trigger area. It is Menu underneath: every part below reads the `menu` context from
// ../menu/menu.rx, so a custom part imports `menu` and the `menu*` props functions from there.
//
// CSS anchor positioning anchors to an element, not a point, so the trigger area holds a zero-size element that
// is moved to the point the menu opens at, and the popup is anchored to it. The browser then places the popup
// below and to the right of the point and flips it at the viewport's edges. The anchor is `position: fixed`, so
// a transformed (or filtered, or `contain`ed) ancestor of the trigger area puts it in the wrong place.
import { action, createContext, createMemo, createSignal, omit, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import {
  MenuRoot,
  MenuPopup,
  MenuItem,
  MenuLinkItem,
  MenuCheckboxItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuGroup,
  MenuGroupLabel,
  MenuSeparator,
  MenuSubmenuRoot,
  MenuSubmenuTrigger,
  type MenuContext,
  type MenuPopupProps,
  menu,
} from "../menu/menu.tsx";
import { mergeProps } from "../../src/internal/impl/props.ts";
import {
  createLongPress,
  elementCorner,
  afterRelease,
  afterPointerRelease,
} from "../../src/internal/impl/menu.ts";
import { type DivProps, type ButtonProps, type AnchorProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type ContextMenuRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // A disabled context menu doesn't open, and the browser's own menu shows instead. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
};

export function ContextMenuRoot(props: ContextMenuRootProps) {
  return (
    <MenuRoot
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
    >
      {props.children}
    </MenuRoot>
  );
}

// Where the menu opens, in viewport coordinates: a point, or a small box around a finger.
export type ContextMenuPoint = { x: number; y: number; width: number; height: number };

type ElementRef = (element: HTMLElement) => void;

type PlacePoint = (point: ContextMenuPoint) => void;

// Spread on the area. `place` moves the anchor (contextMenuAnchor) to the point the menu opens at.
export function contextMenuTrigger(
  c: Accessor<MenuContext>,
  setElement: Accessor<ElementRef>,
  place: Accessor<PlacePoint>,
): Accessor<PartProps> {
  const open = action(function* (): Generator<unknown, void, any> {
    c().openWith("container");
  });
  const contextMenu = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (c().disabled) {
      return;
    }
    // The browser's own menu would cover ours.
    event.preventDefault();
    const fromKey = keyOpened();
    if (fromKey) {
      setKeyOpened(false);
      return;
    }
    // In every engine the release of a press outside an open popover closes it (Firefox and Safari count the
    // right button too), so the menu opens once the press is released (afterPointerRelease). A menu already open
    // closes now and opens again at the new point.
    if (c().open) {
      c().setOpen(false);
    }
    place()({ x: event.clientX, y: event.clientY, width: 0, height: 0 });
    afterPointerRelease(event, open);
  });
  const pointerDown = action(function* (): Generator<unknown, void, any> {
    setKeyOpened(false);
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { target: HTMLElement },
  ): Generator<unknown, void, any> {
    if (c().disabled || event.defaultPrevented) {
      return;
    }
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      const corner = elementCorner(event.target);
      place()({ x: corner.x, y: corner.y, width: 0, height: 0 });
      setKeyOpened(true);
      c().openWith("first-item");
    }
  });
  // Set when the keyboard opened the menu: a platform that raises `contextmenu` for the key too (after the
  // keydown) is then not taken for a second, pointer, request. A pointer press clears it.
  const [keyOpened, setKeyOpened] = createSignal<boolean>(false);
  return createMemo<PartProps>(() => ({
    "data-popup-open": c().open ? "" : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    tabindex: c().disabled ? undefined : 0,
    ref: setElement(),
    onContextMenu: contextMenu,
    onPointerDown: pointerDown,
    onKeyDown: keyDown,
  }));
}

// Spread on an empty <span> inside the area: the element the popup is anchored to.
export function contextMenuAnchor(
  c: Accessor<MenuContext>,
  point: Accessor<ContextMenuPoint>,
): Accessor<PartProps> {
  // An equation of its own, as in popoverTriggerProps: the ref changes the state these props would be made again from.
  const setTrigger = createMemo(() => c().setTrigger);
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-bisque-context-menu-anchor": "",
    style: {
      position: "fixed",
      left: `${point().x}px`,
      top: `${point().y}px`,
      width: `${point().width}px`,
      height: `${point().height}px`,
      "pointer-events": "none",
    },
    ref: setTrigger(),
  }));
}

type TriggerActions = { openAt: (button: HTMLElement) => void };

const triggerActions = createContext<Accessor<TriggerActions>>();

// A single-press alternative inside the trigger area.
export function ContextMenuButton(props: ButtonProps) {
  const click = action(function* (
    event: MouseEvent & { currentTarget: HTMLButtonElement },
  ): Generator<unknown, void, any> {
    if (!event.defaultPrevented && !c().disabled) {
      trigger().openAt(event.currentTarget);
    }
  });
  const c = useContext(menu);
  const trigger = useContext(triggerActions);
  const merged = createMemo(() =>
    latest(() =>
      mergeProps(
        {
          type: "button",
          disabled: c().disabled,
          "aria-haspopup": "menu",
          "aria-expanded": c().open ? "true" : "false",
          "aria-controls": c().popupId,
          onClick: click,
        },
        props,
      ),
    ),
  );
  return <button {...merged()}>{props.children}</button>;
}

// The context-menu key works from the focusable area or any focused descendant.
export function ContextMenuTrigger(props: DivProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const place = action(function* (next: ContextMenuPoint): Generator<unknown, void, any> {
    setPoint(next);
  });
  // A finger resting still for half a second opens it at the finger, with a little room around the point, once
  // the finger lifts: its release would close a menu shown while it was down.
  const open = action(function* (): Generator<unknown, void, any> {
    c().openWith("container");
  });
  const longPress = action(function* (x: number, y: number): Generator<unknown, void, any> {
    if (c().open) {
      c().setOpen(false);
    }
    setPoint({ x: x, y: y, width: 10, height: 10 });
    afterRelease(open);
  });
  const openAt = action(function* (button: HTMLElement): Generator<unknown, void, any> {
    const corner = elementCorner(button);
    place({ x: corner.x, y: corner.y, width: 0, height: 0 });
    c().openWith("first-item");
  });
  const c = useContext(menu);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [point, setPoint] = createSignal<ContextMenuPoint>({ x: 0, y: 0, width: 0, height: 0 });
  createLongPress(
    createMemo(() => !c().disabled),
    element,
    500,
    longPress,
  );
  const own = contextMenuTrigger(
    c,
    () => setElement,
    () => place,
  );
  const anchor = contextMenuAnchor(c, point);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <TriggerActionsProvider value={createMemo(() => ({ openAt: openAt }))}>
      <div {...merged()}>
        <span {...anchor()} />
        {props.children}
      </div>
    </TriggerActionsProvider>
  );
}

// The menu. Default: below the point and starting at it (`side="bottom"`, `align="start"`).
export function ContextMenuPopup(props: MenuPopupProps) {
  return <MenuPopup {...props}>{props.children}</MenuPopup>;
}

export function ContextMenuItem(props: { disabled?: boolean; closeOnClick?: boolean } & DivProps) {
  const rest = omit(props, "disabled", "closeOnClick", "children");
  return (
    <MenuItem disabled={props.disabled} closeOnClick={props.closeOnClick} {...rest}>
      {props.children}
    </MenuItem>
  );
}

export function ContextMenuLinkItem(props: { closeOnClick?: boolean } & AnchorProps) {
  const rest = omit(props, "closeOnClick", "children");
  return (
    <MenuLinkItem closeOnClick={props.closeOnClick} {...rest}>
      {props.children}
    </MenuLinkItem>
  );
}

export function ContextMenuCheckboxItem(
  props: {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    closeOnClick?: boolean;
  } & DivProps,
) {
  const rest = omit(
    props,
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "disabled",
    "closeOnClick",
    "children",
  );
  return (
    <MenuCheckboxItem
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      onCheckedChange={props.onCheckedChange}
      disabled={props.disabled}
      closeOnClick={props.closeOnClick}
      {...rest}
    >
      {props.children}
    </MenuCheckboxItem>
  );
}

export function ContextMenuRadioGroup(
  props: { value?: string; defaultValue?: string; onValueChange?: (value: string) => void } & DivProps,
) {
  // `children` stays unread here: MenuRadioGroup provides what the radio items inside read.
  const rest = omit(props, "value", "defaultValue", "onValueChange");
  return (
    <MenuRadioGroup
      {...rest}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
    >
      {props.children}
    </MenuRadioGroup>
  );
}

export function ContextMenuRadioItem(
  props: { value: string; disabled?: boolean; closeOnClick?: boolean } & DivProps,
) {
  const rest = omit(props, "value", "disabled", "closeOnClick", "children");
  return (
    <MenuRadioItem value={props.value} disabled={props.disabled} closeOnClick={props.closeOnClick} {...rest}>
      {props.children}
    </MenuRadioItem>
  );
}

export function ContextMenuGroup(props: DivProps) {
  return <MenuGroup {...props}>{props.children}</MenuGroup>;
}

export function ContextMenuGroupLabel(props: DivProps) {
  const rest = omit(props, "children");
  return <MenuGroupLabel {...rest}>{props.children}</MenuGroupLabel>;
}

export function ContextMenuSeparator(props: DivProps) {
  return <MenuSeparator {...props} />;
}

export function ContextMenuSubmenuRoot(props: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  children?: JSX.Element;
}) {
  return (
    <MenuSubmenuRoot
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
    >
      {props.children}
    </MenuSubmenuRoot>
  );
}

export function ContextMenuSubmenuTrigger(
  props: { disabled?: boolean; openOnHover?: boolean; delay?: number; closeDelay?: number } & ButtonProps,
) {
  const rest = omit(props, "disabled", "openOnHover", "delay", "closeDelay", "children");
  return (
    <MenuSubmenuTrigger
      disabled={props.disabled}
      openOnHover={props.openOnHover}
      delay={props.delay}
      closeDelay={props.closeDelay}
      {...rest}
    >
      {props.children}
    </MenuSubmenuTrigger>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TriggerActionsProvider = triggerActions;
