// Generated from src/tabs/tabs.rx: change that.

import {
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
import { createPresence, createRovingFocus, createKeptFocus } from "../internal/dom.ts";
import { createSelectedTab } from "../../src/internal/impl/tab-indicator.ts";
import { type DivProps, type ButtonProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type TabsOrientation = "horizontal" | "vertical";

// Which way the selection last moved, from the old tab to the new one. "none" until it first moves.
export type TabsActivationDirection = "left" | "right" | "up" | "down" | "none";

// The selected tab's box inside the list, in px (see TabsIndicator).
export type TabsRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
};

export type TabsEntry = { value: string; disabled: boolean };

export type TabsContext = {
  // The selected value: the `value` prop, else the chosen or default value, else the first enabled tab.
  value: string | undefined;
  orientation: TabsOrientation;
  direction: TabsActivationDirection;
  rect: TabsRect | undefined;
  // The tab that takes focus from Tab: the selected one, else the first enabled one.
  tabStop: string | undefined;
  rootId: string;
  list: HTMLElement | undefined;
  select: (value: string) => void;
  setList: (element: HTMLElement) => void;
  upsertTab: (value: string, disabled: boolean) => void;
  removeTab: (value: string) => void;
};

export const tabs = createContext<Accessor<TabsContext>>();

export type TabsRootProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // Default: horizontal (Left/Right move between tabs); vertical uses Up/Down.
  orientation?: TabsOrientation;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// What a part's element id is built from, so tab and panel can name each other without registering.
function partId(rootId: string, part: string, value: string): string {
  return `${rootId}-${part}-${value}`;
}

export function TabsRoot(props: TabsRootProps) {
  // The app's handler is called in a change of its own (`onFlush`), not in the one that selects the tab: a handler
  // that writes what a loading question reads (`tab := next` with `panel = await load(tab)`), or that is an action
  // awaiting a request, holds its change until the answer lands, and the selection, the roving focus and the
  // indicator would wait with it.
  const select = action(function* (next: string): Generator<unknown, void, any> {
    if (next === current()) {
      return;
    }
    setUncontrolled(next);
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const setList = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeList(element);
  });
  const upsertTab = action(function* (value: string, disabled: boolean): Generator<unknown, void, any> {
    const entry = { value: value, disabled: disabled };
    setEntries((old) =>
      old.some((t) => t.value === value) ? old.map((t) => (t.value === value ? entry : t)) : [...old, entry],
    );
  });
  const removeTab = action(function* (value: string): Generator<unknown, void, any> {
    setEntries((old) => old.filter((t) => t.value !== value));
  });
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(untrack(() => props.defaultValue));
  const [entries, setEntries] = createSignal<TabsEntry[]>([]);
  const [list, writeList] = createSignal<HTMLElement | undefined>(undefined);
  const rootId = createId("tabs");
  const axis = createMemo(() => props.orientation ?? "horizontal");
  const chosen = createMemo(() => props.value ?? uncontrolled());
  const firstEnabled = createMemo(() => entries().find((t) => !t.disabled));
  const chosenExists = createMemo(() => entries().some((t) => t.value === chosen()));
  // A controlled value is shown as given; an uncontrolled one falls back to the first enabled tab while it names
  // no tab (no default, or that tab went away).
  const current = createMemo(() =>
    props.value !== undefined
      ? props.value
      : chosenExists()
        ? chosen()
        : firstEnabled() !== undefined
          ? firstEnabled()!.value
          : chosen(),
  );
  const tabStop = createMemo(() =>
    entries().some((t) => t.value === current())
      ? current()
      : firstEnabled() !== undefined
        ? firstEnabled()!.value
        : undefined,
  );
  const [rect, direction] = createSelectedTab(list, current, axis);
  const value = createMemo(() => props.value);
  const own = createMemo(() => ({ "data-orientation": axis(), "data-activation-direction": direction() }));
  const merged = createMemo(() =>
    mergePropsExcept(own(), props, ["value", "defaultValue", "onValueChange", "orientation"]),
  );
  return (
    <TabsProvider
      value={createMemo(() => ({
        value: current(),
        orientation: axis(),
        direction: direction(),
        rect: rect(),
        tabStop: tabStop(),
        rootId: rootId,
        list: list(),
        select: select,
        setList: setList,
        upsertTab: upsertTab,
        removeTab: removeTab,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </TabsProvider>
  );
}

export type TabsListContext = {
  activateOnFocus: boolean;
};

export const tabsListOptions = createContext<Accessor<TabsListContext>>();

export type TabsListProps = {
  // Select a tab as soon as the arrow keys focus it (automatic activation). Default: false, so the focused tab
  // is selected with Enter or Space (manual activation).
  activateOnFocus?: boolean;
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function tabsList(c: Accessor<TabsContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    role: "tablist",
    "aria-orientation": c().orientation,
    "data-orientation": c().orientation,
    "data-activation-direction": c().direction,
    ref: c().setList,
  }));
}

export function TabsList(props: TabsListProps) {
  const c = useContext(tabs);
  // Through an equation, so the options object is rebuilt when the orientation changes, not with every change
  // of the context (the indicator's rect moves on each selection).
  const axis = createMemo(() => c().orientation);
  createRovingFocus(
    createMemo(() => c().list),
    createMemo(() => ({ orientation: axis(), loop: latest(() => props.loopFocus) ?? true, tabStop: false })),
  );
  const own = tabsList(c);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["activateOnFocus", "loopFocus"])),
  );
  return (
    <TabsListOptionsProvider
      value={createMemo(() => ({ activateOnFocus: latest(() => props.activateOnFocus) ?? false }))}
    >
      <div {...merged()}>{props.children}</div>
    </TabsListOptionsProvider>
  );
}

export type TabsTabProps = {
  value: string;
  // A disabled tab stays in the DOM and is announced, but can't be selected and is skipped by the arrow keys.
  disabled?: boolean;
} & Omit<ButtonProps, "value" | "disabled">;

// Registers the tab with the root while it is mounted (the root keeps the list of tabs only to know the first
// enabled one and whether the value names a tab), so a custom tab built on it needs nothing else.
export function tabsTab(
  c: Accessor<TabsContext>,
  l: Accessor<TabsListContext>,
  value: Accessor<string>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    if (!disabled()) {
      c().select(value());
    }
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    if (l().activateOnFocus && !disabled()) {
      c().select(value());
    }
  });
  const isSelected = createMemo(() => c().value === value());
  watch(
    () => [value()] as const,
    ([$0]) => {
      c().upsertTab($0, disabled());
      return () => {
        c().removeTab($0);
      };
    },
  );
  watch(
    () => [disabled()] as const,
    ([$0]) => {
      return c().upsertTab(value(), $0);
    },
  );
  return createMemo<PartProps>(() => ({
    type: "button",
    role: "tab",
    id: partId(c().rootId, "tab", value()),
    tabindex: c().tabStop === value() ? "0" : "-1",
    "aria-selected": isSelected() ? "true" : "false",
    "aria-controls": isSelected() ? partId(c().rootId, "panel", value()) : undefined,
    "aria-disabled": disabled() ? "true" : undefined,
    "data-bisque-item": "",
    "data-active": isSelected() ? "" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    "data-orientation": c().orientation,
    "data-activation-direction": c().direction,
    onClick: press,
    onFocus: focus,
  }));
}

export function TabsTab(props: TabsTabProps) {
  const c = useContext(tabs);
  const l = useContext(tabsListOptions);
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  const own = tabsTab(
    c,
    l,
    createMemo(() => latest(() => props.value)),
    isDisabled,
  );
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), withoutHandlers(props, isDisabled()), ["value", "disabled"])),
  );
  return <button {...merged()}>{props.children}</button>;
}

export type TabsPanelProps = {
  value: string;
  // Keep the panel in the DOM (hidden) while its tab isn't selected. Default: false.
  keepMounted?: boolean;
} & DivProps;

export function TabsPanel(props: TabsPanelProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const value = createMemo(() => props.value);
  const c = useContext(tabs);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const isSelected = createMemo(() => c().value === value());
  const [mounted, status] = createPresence(isSelected, element);
  // Content that loads or fails inside the selected panel replaces what had focus: focus stays in the panel.
  // Not understood, and relied on: without this effect (a TypeScript effect reading `element` and `isSelected`), a
  // second switch made while the first tab's answer is out waits for that answer. tabs.async.browser.test.ts's
  // first test goes red when it is removed; a `.rx` `effect (isSelected) {}` doesn't stand in for it.
  createKeptFocus(element, isSelected);
  const isHidden = createMemo(() => !isSelected() && !mounted());
  const own = createMemo(() => ({
    id: partId(c().rootId, "panel", value()),
    role: "tabpanel",
    tabindex: isSelected() ? "0" : "-1",
    "aria-labelledby": partId(c().rootId, "tab", value()),
    hidden: isHidden() ? true : undefined,
    "data-hidden": isHidden() ? "" : undefined,
    "data-orientation": c().orientation,
    "data-activation-direction": c().direction,
    "data-starting-style": status() === "starting" ? "" : undefined,
    "data-ending-style": status() === "ending" ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() => mergePropsExcept(own(), props, ["value", "keepMounted"]));
  return (
    <Show when={mounted() || (props.keepMounted === undefined ? false : props.keepMounted)}>
      <div {...merged()}>{props.children}</div>
    </Show>
  );
}

// Follows the selected tab. Its position and size are CSS variables relative to the list:
// `--active-tab-left`, `--active-tab-right`, `--active-tab-top`, `--active-tab-bottom`, `--active-tab-width`,
// `--active-tab-height`. Hidden until the selected tab has a size. Place it inside TabsList.
export function tabsIndicator(c: Accessor<TabsContext>): Accessor<PartProps> {
  const r = createMemo(() => c().rect);
  return createMemo<PartProps>(() => ({
    role: "presentation",
    hidden: r() === undefined || r()!.width === 0 || r()!.height === 0 ? true : undefined,
    "data-orientation": c().orientation,
    "data-activation-direction": c().direction,
    style:
      r() === undefined
        ? undefined
        : {
            "--active-tab-left": `${r()!.left}px`,
            "--active-tab-right": `${r()!.right}px`,
            "--active-tab-top": `${r()!.top}px`,
            "--active-tab-bottom": `${r()!.bottom}px`,
            "--active-tab-width": `${r()!.width}px`,
            "--active-tab-height": `${r()!.height}px`,
          },
  }));
}

export function TabsIndicator(props: SpanProps) {
  const c = useContext(tabs);
  const own = tabsIndicator(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show when={c().value !== undefined}>
      <span {...merged()}>{props.children}</span>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TabsProvider = tabs;
const TabsListOptionsProvider = tabsListOptions;
