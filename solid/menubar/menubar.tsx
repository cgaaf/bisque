// Generated from src/menubar/menubar.rx: change that.

// A bar of menus (File, Edit, View…). Each menu in it is a MenuRoot with its MenuTrigger and popup parts, from
// ../menu/menu.rx: inside a MenubarRoot they become one composite. The triggers are one Tab stop moved through
// with the arrow keys, at most one menu is open, ArrowLeft and ArrowRight in an open menu move to the
// neighbouring one, and while one is open, hovering another trigger opens that one instead.
import { action, createMemo, createSignal } from "solid-js";
import { latest } from "../watch.ts";
import { menubar } from "../menu/menu.tsx";
import { mergePropsExcept } from "../../src/internal/impl/props.ts";
import { createRovingFocus } from "../internal/dom.ts";
import { type DivProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type MenubarRootProps = {
  orientation?: "horizontal" | "vertical";
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
  // Disables every menu in the bar. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function MenubarRoot(props: MenubarRootProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const setOpenMenu = action(function* (
    id: string | undefined,
    focus: "none" | "container" | "first-item" | "last-item",
  ): Generator<unknown, void, any> {
    setOpenFocus(focus);
    writeOpenMenu(id);
  });
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [openMenu, writeOpenMenu] = createSignal<string | undefined>(undefined);
  const [openFocus, setOpenFocus] = createSignal<"none" | "container" | "first-item" | "last-item">(
    "container",
  );
  const dir = createMemo(() => props.orientation ?? "horizontal");
  const loop = createMemo(() => props.loopFocus ?? true);
  const isDisabled = createMemo(() => props.disabled ?? false);
  createRovingFocus(
    element,
    createMemo(() => ({ orientation: dir(), loop: loop(), tabStop: true })),
  );
  const own = createMemo(() => ({
    role: "menubar",
    "aria-orientation": dir(),
    "data-orientation": dir(),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-has-submenu-open": openMenu() !== undefined ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["orientation", "loopFocus", "disabled"])),
  );
  return (
    <MenubarProvider
      value={createMemo(() => ({
        present: true,
        orientation: dir(),
        disabled: isDisabled(),
        loop: loop(),
        openMenu: openMenu(),
        openFocus: openFocus(),
        element: element(),
        setOpenMenu: setOpenMenu,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </MenubarProvider>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const MenubarProvider = menubar;
