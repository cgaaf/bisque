// Generated from src/toolbar/toolbar.rx: change that.

import { action, createMemo, createSignal, omit, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import { createRovingFocus, skipsInToolbar } from "../internal/dom.ts";
import {
  type DivProps,
  type ButtonProps,
  type AnchorProps,
  type InputProps,
  type PartProps,
} from "../types.tsx";
import {
  toolbar,
  toolbarGroup,
  type ToolbarOrientation,
  type ToolbarContext,
  type ToolbarGroupContext,
} from "./context.tsx";
import { button, gateButtonHandlers } from "../button/button.tsx";
import { separator, type SeparatorOrientation } from "../separator/separator.tsx";
import type { JSX } from "@solidjs/web";

export type ToolbarRootProps = {
  // Disables every item. Buttons and inputs stay focusable unless they set `focusableWhenDisabled={false}`.
  disabled?: boolean;
  orientation?: ToolbarOrientation;
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// One Tab stop: the arrow keys along `orientation` move between items, and the item last focused is where Tab
// comes back to.
export function ToolbarRoot(props: ToolbarRootProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const dir = createMemo(() => latest(() => props.orientation) ?? "horizontal");
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  createRovingFocus(
    element,
    createMemo(() => ({
      orientation: dir(),
      loop: latest(() => props.loopFocus) ?? true,
      tabStop: true,
      skips: skipsInToolbar,
    })),
  );
  const own = createMemo(() => ({
    role: "toolbar",
    "aria-orientation": dir(),
    "data-orientation": dir(),
    "data-disabled": isDisabled() ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["orientation", "disabled", "loopFocus"])),
  );
  return (
    <ToolbarProvider
      value={createMemo(() => ({ present: true, disabled: isDisabled(), orientation: dir() }))}
    >
      <div {...merged()}>{props.children}</div>
    </ToolbarProvider>
  );
}

// What every toolbar item carries: it is a roving-focus item and shows the toolbar's orientation.
function itemState(c: Accessor<ToolbarContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({ "data-bisque-item": "", "data-orientation": c().orientation }));
}

export type ToolbarButtonOptions = {
  disabled?: boolean;
  // Default: true, so a disabled button can still be reached with the arrow keys and announced.
  focusableWhenDisabled?: boolean;
  // Pass false when the element playing the button isn't a <button>. Default: true.
  native?: boolean;
};

export function toolbarButton(
  c: Accessor<ToolbarContext>,
  g: Accessor<ToolbarGroupContext>,
  o: Accessor<ToolbarButtonOptions>,
): Accessor<PartProps> {
  const isDisabled = createMemo(() => c().disabled || g().disabled || (latest(() => o().disabled) ?? false));
  const focusable = createMemo(() => latest(() => o().focusableWhenDisabled) ?? true);
  const own = button(
    createMemo(() => ({
      disabled: isDisabled(),
      focusableWhenDisabled: focusable(),
      native: latest(() => o().native) ?? true,
      composite: true,
    })),
  );
  const item = itemState(c);
  return createMemo<PartProps>(() => ({
    ...own(),
    ...item(),
    "data-focusable": focusable() ? "" : undefined,
  }));
}

export type ToolbarButtonProps = {
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
} & Omit<ButtonProps, "disabled">;

export function ToolbarButton(props: ToolbarButtonProps) {
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const rest = omit(props, "disabled", "focusableWhenDisabled", "children");
  const c = useContext(toolbar);
  const g = useContext(toolbarGroup);
  const own = toolbarButton(
    c,
    g,
    createMemo(() => ({
      disabled: latest(() => disabled()),
      focusableWhenDisabled: latest(() =>
        props.focusableWhenDisabled === undefined ? true : props.focusableWhenDisabled,
      ),
    })),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => c().disabled || g().disabled || latest(() => disabled())),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}

// A link can't be disabled; it is an item like the others.
export function toolbarLink(c: Accessor<ToolbarContext>): Accessor<PartProps> {
  const item = itemState(c);
  return item;
}

export function ToolbarLink(props: AnchorProps) {
  const c = useContext(toolbar);
  const own = toolbarLink(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <a {...merged()}>{props.children}</a>;
}

export type ToolbarInputOptions = {
  disabled?: boolean;
  // Default: true. A focusable disabled input takes focus but no typing.
  focusableWhenDisabled?: boolean;
};

// In the input the arrow keys move the caret; they move to the next item only from the end of the text (or the
// start, going back). Home and End stay with the input.
export function toolbarInput(
  c: Accessor<ToolbarContext>,
  g: Accessor<ToolbarGroupContext>,
  o: Accessor<ToolbarInputOptions>,
): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (isDisabled() && event.key !== "Tab") {
      event.preventDefault();
    }
  });
  const block = action(function* (event: Event): Generator<unknown, void, any> {
    if (isDisabled()) {
      event.preventDefault();
    }
  });
  const isDisabled = createMemo(() => c().disabled || g().disabled || (latest(() => o().disabled) ?? false));
  const focusable = createMemo(() => latest(() => o().focusableWhenDisabled) ?? true);
  const item = itemState(c);
  return createMemo<PartProps>(() => ({
    ...item(),
    disabled: isDisabled() && !focusable() ? true : undefined,
    "aria-disabled": isDisabled() && focusable() ? "true" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    "data-focusable": focusable() ? "" : undefined,
    onKeyDown: keyDown,
    onClick: block,
    onPointerDown: block,
  }));
}

export type ToolbarInputProps = {
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
} & Omit<InputProps, "disabled">;

export function ToolbarInput(props: ToolbarInputProps) {
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const rest = omit(props, "disabled", "focusableWhenDisabled");
  const c = useContext(toolbar);
  const g = useContext(toolbarGroup);
  const own = toolbarInput(
    c,
    g,
    createMemo(() => ({
      disabled: latest(() => disabled()),
      focusableWhenDisabled: latest(() =>
        props.focusableWhenDisabled === undefined ? true : props.focusableWhenDisabled,
      ),
    })),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => c().disabled || g().disabled || latest(() => disabled())),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <input {...merged()} />;
}

export type ToolbarGroupProps = {
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// Groups items for assistive technology; `disabled` disables the items in it.
export function ToolbarGroup(props: ToolbarGroupProps) {
  const c = useContext(toolbar);
  const isDisabled = createMemo(() => c().disabled || (latest(() => props.disabled) ?? false));
  const own = createMemo(() => ({
    role: "group",
    "data-orientation": c().orientation,
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["disabled"])));
  return (
    <ToolbarGroupProvider value={createMemo(() => ({ disabled: isDisabled() }))}>
      <div {...merged()}>{props.children}</div>
    </ToolbarGroupProvider>
  );
}

// A separator across the toolbar: vertical in a horizontal toolbar, unless `orientation` says otherwise.
export function ToolbarSeparator(props: { orientation?: SeparatorOrientation } & DivProps) {
  const c = useContext(toolbar);
  const across = createMemo<SeparatorOrientation>(() =>
    c().orientation === "vertical" ? "horizontal" : "vertical",
  );
  const own = separator(createMemo(() => latest(() => props.orientation) ?? across()));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["orientation"])));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const ToolbarProvider = toolbar;
const ToolbarGroupProvider = toolbarGroup;
