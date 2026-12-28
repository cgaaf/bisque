// Generated from src/button/button.rx: change that.

import { action, createMemo, createSignal, omit, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createRef } from "../../src/internal/impl/props.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import { clickElement } from "../internal/dom.ts";
import { type ButtonProps, type PartProps } from "../types.tsx";

export type ButtonOptions = {
  disabled?: boolean;
  // Keep the button in the Tab order while disabled, so it can still be found and announced. Default: false.
  focusableWhenDisabled?: boolean;
  // Whether the element is a native <button>. Pass false to make a <span>, <div> or <a> act as one: it gets
  // `role="button"`, a tab stop, and Enter and Space activation. Default: true.
  native?: boolean;
  // Whether the element is an item of a roving-focus list (toolbar, toggle group), whose `tabindex` the list
  // manages. Default: false.
  composite?: boolean;
};

// Button behaviour for the element that plays one. The consumer's activation handlers must be dropped while it
// is disabled: `mergeProps(button(o), gateButtonHandlers(rest, disabled))`.
export function button(o: Accessor<ButtonOptions>): Accessor<PartProps> {
  const writeElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(el);
  });
  const click = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (disabled()) {
      event.preventDefault();
    }
  });
  const pointerDown = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (disabled()) {
      event.preventDefault();
    }
  });
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (disabled()) {
      // A focusable disabled button keeps focus moving (Tab) and what is around it closing (Escape), but does nothing else.
      if (focusable() && event.key !== "Tab" && event.key !== "Escape") {
        event.preventDefault();
      }
      return;
    }
    if (native() || event.target !== event.currentTarget) {
      return;
    }
    if (event.key === " ") {
      // Space activates on key up, as a native button does; stop the page from scrolling now.
      event.preventDefault();
    } else {
      if (event.key === "Enter" && !isLink(event.currentTarget)) {
        // A link already follows itself on Enter.
        event.preventDefault();
        clickElement(event.currentTarget);
      }
    }
  });
  const keyUp = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (disabled() || native() || event.target !== event.currentTarget) {
      return;
    }
    if (event.key === " " && !event.defaultPrevented) {
      clickElement(event.currentTarget);
    }
  });
  const disabled = createMemo(() => latest(() => o().disabled) ?? false);
  const focusable = createMemo(() => latest(() => o().focusableWhenDisabled) ?? false);
  const native = createMemo(() => latest(() => o().native) ?? true);
  const composite = createMemo(() => latest(() => o().composite) ?? false);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  // A native button disabled while it has focus (`disabled={pending? request}`) loses it; it takes focus back when
  // re-enabled, if focus hasn't moved elsewhere.
  createFocusKeeper(
    element,
    createMemo(() => native() && disabled() && !focusable()),
  );
  return createMemo<PartProps>(() => ({
    type: native() ? "button" : undefined,
    role: native() ? undefined : "button",
    disabled: native() && disabled() && !focusable() ? true : undefined,
    "aria-disabled": disabled() && (focusable() || !native()) ? "true" : undefined,
    tabindex: composite() || native() ? undefined : disabled() && !focusable() ? "-1" : "0",
    "data-disabled": disabled() ? "" : undefined,
    onClick: click,
    onPointerDown: pointerDown,
    onKeyDown: keyDown,
    onKeyUp: keyUp,
    ref: setElement,
  }));
}

// The consumer's props without the handlers that activate a button (click, mouse and pointer down, key down and
// up) while `disabled`. Others, such as `onFocus` and `onMouseEnter`, still run: a disabled button that stays
// focusable can still show a tooltip.
export function gateButtonHandlers(external: Accessor<any>, disabled: Accessor<boolean>): Accessor<any> {
  const others = createMemo(() =>
    omit(external(), "onClick", "onMouseDown", "onPointerDown", "onKeyDown", "onKeyUp"),
  );
  return createMemo<any>(() => (disabled() ? others() : external()));
}

function isLink(element: HTMLElement): boolean {
  return element.tagName === "A" && element.hasAttribute("href");
}

export type ButtonRootProps = {
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
} & Omit<ButtonProps, "disabled">;

export function Button(props: ButtonRootProps) {
  const disabled = createMemo(() => (props.disabled === undefined ? false : props.disabled));
  const rest = omit(props, "disabled", "focusableWhenDisabled", "children");
  const own = button(
    createMemo(() => ({
      disabled: latest(() => disabled()),
      focusableWhenDisabled: latest(() =>
        props.focusableWhenDisabled === undefined ? false : props.focusableWhenDisabled,
      ),
    })),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => latest(() => disabled())),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}
