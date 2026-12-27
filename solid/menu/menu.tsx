// Generated from src/menu/menu.rx: change that.

// A menu on the native `popover` attribute. The browser provides the top layer, closing on Escape and on a press
// outside, nesting (a submenu's popup sits inside its parent's, so the browser keeps the parent open while it is
// open and closes it with the parent), and the placement against the trigger with CSS anchor positioning. The
// platform has no menu keyboard model, so this family adds it: roving focus and typeahead between items, item
// kinds and their activation, moving focus into the menu on open and back to the trigger on close, and the ARIA
// roles. There is no Portal, Positioner or Backdrop part: the popup is the positioned element, styled with
// `:popover-open` and `@starting-style`. It stays in the document while closed, its content from the first opening on.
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
import { mergeProps, mergePropsExcept, withoutHandlers, createId } from "../../src/internal/impl/props.ts";
import {
  createRovingFocus,
  createTypeahead,
  focusElement,
  clickElement,
  focusListItem,
} from "../internal/dom.ts";
import { createHoverIntent } from "../../src/internal/impl/overlay.ts";
import { createMenuFocus, adjacentItem } from "../../src/internal/impl/menu.ts";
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
  type PartProps,
  type PlacementProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

// Where focus goes when a menu opens: its popup, its first or last item, or nowhere (a submenu opened by hover).
export type MenuOpenFocus = "none" | "container" | "first-item" | "last-item";

// `trigger` is the element the popup is anchored to: the MenuTrigger, a submenu's trigger item, or a context
// menu's point.
export type MenuContext = PopoverState & {
  // Names this menu in a Menubar (MenubarContext.openMenu).
  menuId: string;
  openFocus: MenuOpenFocus;
  openWith: (focus: MenuOpenFocus) => void;
  disabled: boolean;
  // Closes this menu and every menu it is nested in: choosing an item, Tab.
  closeTree: () => void;
  isSubmenu: boolean;
  // In a menubar: opens the menu `direction` triggers along from this tree's top-level trigger.
  moveInMenubar: (direction: number) => void;
};

export const menu = createContext<Accessor<MenuContext>>();

// What a Menubar shares with the menus in it. `present` is false outside one.
export type MenubarContext = {
  present: boolean;
  orientation: "horizontal" | "vertical";
  disabled: boolean;
  loop: boolean;
  // The `menuId` of the menu that is open, if one is.
  openMenu: string | undefined;
  openFocus: MenuOpenFocus;
  element: HTMLElement | undefined;
  setOpenMenu: (id: string | undefined, focus: MenuOpenFocus) => void;
};

export const menubar = createContext<Accessor<MenubarContext>>(() => ({
  present: false,
  orientation: "horizontal",
  disabled: false,
  loop: true,
  openMenu: undefined,
  openFocus: "container",
  element: undefined,
  setOpenMenu: (id, focus) => undefined,
}));

export type MenuRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  // Called after the browser or a part opened or closed it. A press outside and Escape can't be refused: a
  // controlled menu that keeps `open` true is shown again.
  onOpenChange?: (open: boolean) => void;
  // A disabled menu doesn't open. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
};

export function MenuRoot(props: MenuRootProps) {
  // The app's handler is called in a change of its own (`onFlush`), never in the one that opens or closes the menu:
  // a handler that writes what a loading question reads (items that load when it opens), or that is an action
  // awaiting a request, holds its change until the answer lands, and the menu (and the browser's popover, put back
  // in step with the held state) would wait with it.
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const changed = action(function* (next: boolean): Generator<unknown, void, any> {
    if (inBar()) {
      if (next) {
        bar().setOpenMenu(menuId, localFocus());
      } else {
        if (bar().openMenu === menuId) {
          bar().setOpenMenu(undefined, "container");
        }
      }
    } else {
      notifyOpen(next);
    }
  });
  const reportBar = action(function* (next: boolean): Generator<unknown, void, any> {
    const was = reported();
    if (next !== was) {
      setReported(next);
      notifyOpen(next);
    }
  });
  const openWith = action(function* (focus: MenuOpenFocus): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    if (inBar()) {
      if (bar().openMenu === menuId) {
        return;
      }
      bar().setOpenMenu(menuId, focus);
      return;
    }
    setLocalFocus(focus);
    state().setOpen(true);
  });
  const closeTree = action(function* (): Generator<unknown, void, any> {
    state().setOpen(false);
  });
  const moveInMenubar = action(function* (direction: number): Generator<unknown, void, any> {
    if (!inBar()) {
      return;
    }
    const next = adjacentItem(bar().element, state().trigger, direction, bar().loop);
    if (!next) {
      return;
    }
    const id = next.getAttribute("data-bisque-menu-id");
    if (id) {
      bar().setOpenMenu(id, "first-item");
    } else {
      state().setOpen(false);
      focusElement(next);
    }
  });
  const bar = useContext(menubar);
  const [localFocus, setLocalFocus] = createSignal<MenuOpenFocus>("container");
  const menuId = createId("menu");
  const inBar = createMemo(() => bar().present);
  const isDisabled = createMemo(() => (props.disabled ?? false) || bar().disabled);
  // In a menubar the bar holds which menu is open, and it changes in more ways than this menu sees (ArrowLeft and
  // ArrowRight move to a neighbour, opening one closes the other), so the handler follows the bar's state.
  const barOpen = createMemo(() => inBar() && bar().openMenu === menuId);
  const [reported, setReported] = createSignal<boolean>(false);
  const state = createPopoverState(
    createMemo(() => (inBar() ? bar().openMenu === menuId : props.open)),
    untrack(() => props.defaultOpen ?? false),
    () => changed,
  );
  const openFocus = createMemo(() => (inBar() ? bar().openFocus : localFocus()));
  createMenuFocus(state, openFocus, () => true);
  watch(
    () => [barOpen()] as const,
    ([$0]) => {
      if (inBar()) {
        reportBar($0);
      }
    },
  );
  return (
    <MenuProvider
      value={createMemo(() => ({
        ...state(),
        menuId: menuId,
        openFocus: openFocus(),
        openWith: openWith,
        disabled: isDisabled(),
        closeTree: closeTree,
        isSubmenu: false,
        moveInMenubar: moveInMenubar,
      }))}
    >
      {<>{props.children}</>}
    </MenuProvider>
  );
}

// Spread on a <button>. `popovertarget` is there so the browser doesn't count a press on the trigger as a press
// outside the open menu; the click itself is the menu's (it is prevented, so the browser doesn't toggle), which
// lets a menubar keep a menu open that hovering opened.
export function menuTrigger(c: Accessor<MenuContext>, bar: Accessor<MenubarContext>): Accessor<PartProps> {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
    // Read into a local: narrowing `hoverOpened` itself would narrow the type rx-tsc gives its write.
    const stick = hoverOpened();
    if (c().open && stick) {
      setHoverOpened(false);
    } else {
      if (c().open) {
        c().setOpen(false);
      } else {
        c().openWith("container");
      }
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (
      event.key === "Enter" ||
      event.key === " " ||
      (vertical() && bar().present ? event.key === "ArrowRight" : event.key === "ArrowDown")
    ) {
      event.preventDefault();
      c().openWith("first-item");
    } else {
      if (event.key === "ArrowUp" && !(bar().present && vertical())) {
        event.preventDefault();
        c().openWith("last-item");
      }
    }
  });
  // In a menubar with a menu open, moving the pointer onto another trigger opens its menu instead.
  const pointerEnter = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (
      bar().present &&
      !c().disabled &&
      event.pointerType !== "touch" &&
      bar().openMenu !== undefined &&
      bar().openMenu !== c().menuId
    ) {
      setHoverOpened(true);
      c().openWith("container");
    }
  });
  const pointerLeave = action(function* (): Generator<unknown, void, any> {
    setHoverOpened(false);
  });
  const vertical = createMemo(() => bar().orientation === "vertical");
  // Set while the pointer that opened the menu by hovering is still on the trigger: its click keeps it open.
  const [hoverOpened, setHoverOpened] = createSignal<boolean>(false);
  return createMemo<PartProps>(() => ({
    type: "button",
    popovertarget: c().popupId,
    role: bar().present ? "menuitem" : undefined,
    disabled: c().disabled ? true : undefined,
    "aria-haspopup": "menu",
    "aria-expanded": c().open ? "true" : "false",
    "aria-controls": c().popupId,
    "data-popup-open": c().open ? "" : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    "data-bisque-item": bar().present ? "" : undefined,
    "data-bisque-menu-id": bar().present ? c().menuId : undefined,
    ref: c().setTrigger,
    onClick: press,
    onKeyDown: keyDown,
    onPointerEnter: pointerEnter,
    onPointerLeave: pointerLeave,
  }));
}

export function MenuTrigger(props: ButtonProps) {
  const c = useContext(menu);
  const bar = useContext(menubar);
  const own = menuTrigger(c, bar);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export type MenuPopupProps = {
  // Which side of the trigger it sits on; the browser flips it when it doesn't fit. Default: "bottom"; "right"
  // for a submenu and in a vertical menubar.
  side?: "top" | "bottom" | "left" | "right";
  // Which edge of the trigger it lines up with. Default: "start".
  align?: "start" | "center" | "end";
  // Gap between trigger and popup, in pixels. Default: 0.
  sideOffset?: number;
  // How far it is moved along the trigger's edge from its `align` position, in pixels. Default: 0.
  alignOffset?: number;
} & DivProps;

// The menu: a `popover="auto"` element placed against its trigger. A submenu's popup is declared inside the
// parent's popup, which is what makes the browser treat it as nested.
export function menuPopup(
  c: Accessor<MenuContext>,
  bar: Accessor<MenubarContext>,
  place: Accessor<PlacementProps>,
): Accessor<PartProps> {
  function defaultSide(): "right" | "bottom" {
    return c().isSubmenu || (bar().present && bar().orientation === "vertical") ? "right" : "bottom";
  }
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement; target: HTMLElement },
  ): Generator<unknown, void, any> {
    // A submenu's popup is inside this one, so its key events bubble through here: leave them to it.
    if (event.defaultPrevented || event.target.closest("[popover]") !== event.currentTarget) {
      return;
    }
    if (event.key === "Tab") {
      // Tab leaves the menu, so the whole tree closes.
      c().closeTree();
    } else {
      if (event.key === "ArrowLeft" && c().isSubmenu) {
        event.preventDefault();
        c().setOpen(false);
      } else {
        if (
          bar().present &&
          bar().orientation === "horizontal" &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")
        ) {
          event.preventDefault();
          c().moveInMenubar(event.key === "ArrowRight" ? 1 : -1);
        }
      }
    }
  });
  const base = popoverPopupProps(c, "auto", place, defaultSide, "start");
  const typeahead = createTypeahead();
  createRovingFocus(
    createMemo(() => c().popup),
    createMemo(() => ({ orientation: "vertical", loop: true, typeahead: typeahead, tabStop: false })),
  );
  return createMemo<PartProps>(() => ({
    ...base(),
    role: "menu",
    tabindex: "-1",
    "aria-orientation": "vertical",
    "data-bisque-list": "",
    onKeyDown: keyDown,
  }));
}

export function MenuPopup(props: MenuPopupProps) {
  const c = useContext(menu);
  const bar = useContext(menubar);
  const own = menuPopup(c, bar, () => props);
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

// What every kind of item shares: it is a roving-focus item, highlights under the pointer, and activates on
// Enter and Space.
function itemBase(disabled: Accessor<boolean>): Accessor<PartProps> {
  const focus = action(function* (): Generator<unknown, void, any> {
    setHighlighted(true);
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    setHighlighted(false);
  });
  const pointerMove = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!disabled()) {
      focusElement(event.currentTarget);
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      clickElement(event.currentTarget);
    }
  });
  const [highlighted, setHighlighted] = createSignal(false);
  return createMemo<PartProps>(() => ({
    tabindex: "-1",
    "data-bisque-item": "",
    "data-highlighted": highlighted() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    "aria-disabled": disabled() ? "true" : undefined,
    onFocus: focus,
    onBlur: blur,
    onPointerMove: pointerMove,
    onKeyDown: keyDown,
  }));
}

export type MenuItemProps = {
  disabled?: boolean;
  // Whether choosing the item closes the menu (and every menu it is nested in). Default: true.
  closeOnClick?: boolean;
} & DivProps;

export function menuItem(
  c: Accessor<MenuContext>,
  disabled: Accessor<boolean>,
  closeOnClick: Accessor<boolean>,
): Accessor<PartProps> {
  // The consumer's `onClick` runs first, in the same instant: when it starts an action (a save), a plain close here
  // would join that action's hold and the menu would stay open until the server answered. Closing is its own change.
  const close = action(function* (): Generator<unknown, void, any> {
    c().closeTree();
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (!disabled() && closeOnClick()) {
      onFlush(() => {
        close();
      });
    }
  });
  const base = itemBase(disabled);
  return createMemo<PartProps>(() => ({ role: "menuitem", ...base(), onClick: click }));
}

export function MenuItem(props: MenuItemProps) {
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const c = useContext(menu);
  const own = menuItem(
    c,
    createMemo(() => latest(() => disabled())),
    createMemo(() => latest(() => (props.closeOnClick === undefined ? true : props.closeOnClick))),
  );
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), withoutHandlers(props, disabled()), ["disabled", "closeOnClick"])),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type MenuLinkItemProps = {
  // Whether following the link closes the menu; the page usually changes anyway. Default: false.
  closeOnClick?: boolean;
} & AnchorProps;

// A menu item that is a link: Enter follows it.
export function menuLinkItem(c: Accessor<MenuContext>, closeOnClick: Accessor<boolean>): Accessor<PartProps> {
  // Its own change, as MenuItem's close.
  const close = action(function* (): Generator<unknown, void, any> {
    c().closeTree();
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (closeOnClick()) {
      onFlush(() => {
        close();
      });
    }
  });
  const base = itemBase(() => false);
  return createMemo<PartProps>(() => ({ role: "menuitem", ...base(), onClick: click }));
}

export function MenuLinkItem(props: MenuLinkItemProps) {
  const c = useContext(menu);
  const own = menuLinkItem(
    c,
    createMemo(() => latest(() => (props.closeOnClick === undefined ? false : props.closeOnClick))),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["closeOnClick"])));
  return <a {...merged()}>{props.children}</a>;
}

export type MenuCheckboxItemProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  // Default: false, so several boxes can be ticked without reopening the menu.
  closeOnClick?: boolean;
} & DivProps;

export function MenuCheckboxItem(props: MenuCheckboxItemProps) {
  // Its own change, as MenuItem's close.
  const close = action(function* (): Generator<unknown, void, any> {
    c().closeTree();
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    const next = !isChecked();
    setUncontrolled(next);
    // In a change of its own: a handler that saves (an action) or writes what a loading question reads must not
    // hold the tick, the menu's highlight or its closing.
    if (props.onCheckedChange) {
      const report = props.onCheckedChange;
      onFlush(() => {
        report(next);
      });
    }
    if (props.closeOnClick ?? false) {
      onFlush(() => {
        close();
      });
    }
  });
  const c = useContext(menu);
  const [uncontrolled, setUncontrolled] = createSignal(untrack(() => props.defaultChecked ?? false));
  const isChecked = createMemo(() => props.checked ?? uncontrolled());
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  const base = itemBase(isDisabled);
  const own = createMemo(() => ({
    role: "menuitemcheckbox",
    "aria-checked": isChecked() ? "true" : "false",
    "data-checked": isChecked() ? "" : undefined,
    "data-unchecked": isChecked() ? undefined : "",
    ...base(),
    onClick: click,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), withoutHandlers(props, isDisabled()), [
        "checked",
        "defaultChecked",
        "onCheckedChange",
        "disabled",
        "closeOnClick",
      ]),
    ),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type MenuRadioGroupContext = {
  value: string | undefined;
  select: (value: string) => void;
};

export const menuRadioGroup = createContext<Accessor<MenuRadioGroupContext>>();

export type MenuRadioGroupProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
} & DivProps;

export function MenuRadioGroup(props: MenuRadioGroupProps) {
  const select = action(function* (value: string): Generator<unknown, void, any> {
    setUncontrolled(value);
    // In a change of its own, as MenuCheckboxItem's handler.
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(value);
      });
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(untrack(() => props.defaultValue));
  const current = createMemo(() => props.value ?? uncontrolled());
  const value = createMemo(() => props.value);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept({ role: "group" }, props, ["value", "defaultValue", "onValueChange"])),
  );
  return (
    <MenuRadioGroupProvider value={createMemo(() => ({ value: current(), select: select }))}>
      <div {...merged()}>{props.children}</div>
    </MenuRadioGroupProvider>
  );
}

export type MenuRadioItemProps = {
  value: string;
  disabled?: boolean;
  closeOnClick?: boolean;
} & DivProps;

export function MenuRadioItem(props: MenuRadioItemProps) {
  // Its own change, as MenuItem's close.
  const close = action(function* (): Generator<unknown, void, any> {
    c().closeTree();
  });
  const click = action(function* (): Generator<unknown, void, any> {
    if (disabled()) {
      return;
    }
    group().select(value());
    if (props.closeOnClick === undefined ? false : props.closeOnClick) {
      onFlush(() => {
        close();
      });
    }
  });
  const value = createMemo(() => props.value);
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const c = useContext(menu);
  const group = useContext(menuRadioGroup);
  const base = itemBase(createMemo(() => latest(() => disabled())));
  const isChecked = createMemo(() => group().value === latest(() => value()));
  const own = createMemo(() => ({
    role: "menuitemradio",
    "aria-checked": isChecked() ? "true" : "false",
    "data-checked": isChecked() ? "" : undefined,
    "data-unchecked": isChecked() ? undefined : "",
    ...base(),
    onClick: click,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), withoutHandlers(props, disabled()), ["value", "disabled", "closeOnClick"]),
    ),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type MenuGroupContext = {
  labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
};

export const menuGroup = createContext<Accessor<MenuGroupContext>>();

export function MenuGroup(props: DivProps) {
  const setLabelId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeLabelId(id);
  });
  const [labelId, writeLabelId] = createSignal<string | undefined>(undefined);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "group", "aria-labelledby": labelId() }, props)),
  );
  return (
    <MenuGroupProvider value={createMemo(() => ({ labelId: labelId(), setLabelId: setLabelId }))}>
      <div {...merged()}>{props.children}</div>
    </MenuGroupProvider>
  );
}

export function MenuGroupLabel(props: DivProps) {
  const group = useContext(menuGroup);
  const id = createId("menu-group-label");
  const merged = createMemo(() => latest(() => mergeProps({ id: id, role: "presentation" }, props)));
  // No cleanup: a label removed with its `for` row (items replaced by a new answer) can't call an action from a
  // cleanup (ACTION_CALLED_IN_OWNED_SCOPE), and its group goes with it.
  watch(
    () => [],
    () => {
      return group().setLabelId(id);
    },
  );
  return <div {...merged()}>{props.children}</div>;
}

export function MenuSeparator(props: DivProps) {
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "separator", "aria-orientation": "horizontal" }, props)),
  );
  return <div {...merged()}>{props.children}</div>;
}

// Escape closes only the innermost open menu, as the browser does for nested popovers, and focus returns to the
// submenu's trigger. (Base UI's `closeParentOnEsc` is not offered: the browser decides.)
export type MenuSubmenuRootProps = {
  open?: boolean;
  // Default: false.
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // A disabled submenu doesn't open; it is also disabled when its parent menu is. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
};

// A menu inside a menu: holds a MenuSubmenuTrigger (an item of the parent) and the submenu's own MenuPopup,
// declared inside the parent's MenuPopup. The parts beneath it read it as `menu`, like a top-level menu.
export function MenuSubmenuRoot(props: MenuSubmenuRootProps) {
  // Read here and passed down: in a component that provides `menu`, `use menu` sees its own provision.
  const parent = useContext(menu);
  return (
    <SubmenuProvider
      parent={parent()}
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={props.onOpenChange}
      disabled={props.disabled}
    >
      {props.children}
    </SubmenuProvider>
  );
}

function SubmenuProvider(props: MenuSubmenuRootProps & { parent: MenuContext }) {
  // The app's handler in a change of its own, as MenuRoot's.
  const notifyOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const openWith = action(function* (focus: MenuOpenFocus): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    setOpenFocus(focus);
    state().setOpen(true);
  });
  const closeTree = action(function* (): Generator<unknown, void, any> {
    state().setOpen(false);
    parent().closeTree();
  });
  const parent = createMemo(() => props.parent);
  const [openFocus, setOpenFocus] = createSignal<MenuOpenFocus>("none");
  // The browser closes the submenu with its parent (it is nested in it) and reports it through `toggle`.
  const state = createPopoverState(
    createMemo(() => props.open),
    untrack(() => props.defaultOpen ?? false),
    () => notifyOpen,
  );
  const isDisabled = createMemo(() => (props.disabled ?? false) || parent().disabled);
  createMenuFocus(state, openFocus, () => parent().open);
  return (
    <MenuProvider
      value={createMemo(() => ({
        ...state(),
        menuId: state().popupId,
        openFocus: openFocus(),
        openWith: openWith,
        disabled: isDisabled(),
        closeTree: closeTree,
        isSubmenu: true,
        moveInMenubar: parent().moveInMenubar,
      }))}
    >
      {<>{props.children}</>}
    </MenuProvider>
  );
}

export type MenuSubmenuTriggerProps = {
  disabled?: boolean;
  // Whether resting the pointer on the trigger opens the submenu. Default: true.
  openOnHover?: boolean;
  // How long the pointer rests on the trigger before the submenu opens, in ms. Default: 100.
  delay?: number;
  // How long after the pointer leaves (and not towards the submenu) before it closes, in ms. Default: 0.
  closeDelay?: number;
} & ButtonProps;

// An item of the parent menu that opens the submenu: on hover (the pointer may cross other items on its way to the
// submenu without closing it), on click, and on ArrowRight, Enter and Space, which also move focus into it.
// Spread it on a <button>: like MenuTrigger, its `popovertarget` keeps a press on it from closing the submenu
// (a press on any other part of the parent menu does close it), and the click itself is prevented.
export function menuSubmenuTrigger(
  c: Accessor<MenuContext>,
  disabled: Accessor<boolean>,
  props: Accessor<{ openOnHover?: boolean; delay?: number; closeDelay?: number }>,
): Accessor<PartProps> {
  function opensOnHover(): boolean {
    return latest(() => props().openOnHover) ?? true;
  }
  const hoverChange = action(function* (
    next: boolean,
    reason: "hover" | "focus" | "press" | "group",
  ): Generator<unknown, void, any> {
    if (next) {
      c().openWith("none");
    } else {
      c().setOpen(false);
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (disabled()) {
      return;
    }
    if (event.key === "ArrowRight" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (c().open) {
        focusListItem(c().popup, "first");
      } else {
        c().openWith("first-item");
      }
    } else {
      if (
        c().open &&
        (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End")
      ) {
        // The highlight moved to another item of the parent menu.
        c().setOpen(false);
      }
    }
  });
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
    if (disabled()) {
      return;
    }
    if (!c().open) {
      c().openWith("none");
    } else {
      if (!opensOnHover()) {
        c().setOpen(false);
      }
    }
  });
  const base = itemBase(disabled);
  createHoverIntent(
    c,
    () => opensOnHover() && !disabled(),
    () => ({
      openDelay: props().delay ?? 100,
      closeDelay: props().closeDelay ?? 0,
      hoverablePopup: true,
      focus: false,
      focusDelay: 0,
      closeOnPress: false,
      group: undefined,
    }),
    hoverChange,
  );
  return createMemo<PartProps>(() => ({
    role: "menuitem",
    type: "button",
    popovertarget: c().popupId,
    ...base(),
    "aria-haspopup": "menu",
    "aria-expanded": c().open ? "true" : "false",
    "aria-controls": c().popupId,
    "data-popup-open": c().open ? "" : undefined,
    ref: c().setTrigger,
    onClick: click,
    onKeyDown: keyDown,
  }));
}

export function MenuSubmenuTrigger(props: MenuSubmenuTriggerProps) {
  const c = useContext(menu);
  const isDisabled = createMemo(() => (props.disabled ?? false) || c().disabled);
  const own = menuSubmenuTrigger(c, isDisabled, () => props);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), withoutHandlers(props, isDisabled()), [
        "disabled",
        "openOnHover",
        "delay",
        "closeDelay",
      ]),
    ),
  );
  return <button {...merged()}>{props.children}</button>;
}

// Spread on an element inside the popup: it is placed on the popup's edge that faces the trigger, centred on the
// trigger, and carries the popup's `data-side`. The shape (a rotated square, an SVG) is the stylesheet's.
export function menuArrow(c: Accessor<MenuContext>): Accessor<PartProps> {
  const base = popoverArrowProps(c);
  return base;
}

export function MenuArrow(props: DivProps) {
  const c = useContext(menu);
  const own = menuArrow(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const MenuProvider = menu;
const MenuRadioGroupProvider = menuRadioGroup;
const MenuGroupProvider = menuGroup;
