// Generated from src/toggle-group/toggle-group.rx: change that.

import { action, createMemo, createSignal, onFlush, untrack, useContext } from "solid-js";
import { latest } from "../watch.ts";
import { mergePropsExcept, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import { createRovingFocus } from "../internal/dom.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { type DivProps } from "../types.tsx";
import { toggleGroup, type ToggleGroupContext } from "./context.tsx";
import { toolbar, toolbarGroup } from "../toolbar/context.tsx";
import type { JSX } from "@solidjs/web";

export type ToggleGroupOrientation = "horizontal" | "vertical";

export type ToggleGroupProps = {
  // The values of the pressed toggles.
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  // Whether several toggles can be pressed at once. Default: false (pressing one releases the other).
  multiple?: boolean;
  disabled?: boolean;
  orientation?: ToggleGroupOrientation;
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// One Tab stop over its toggles, moved with the arrow keys, Home and End. Inside a toolbar the toolbar owns the
// keyboard instead, and the toggles are its items.
export function ToggleGroup(props: ToggleGroupProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const setPressed = action(function* (value: string, pressed: boolean): Generator<unknown, void, any> {
    const others = current().filter((v) => v !== value);
    const next = pressed ? (isMultiple() ? [...others, value] : [value]) : isMultiple() ? others : [];
    setUncontrolled(next);
    // In a change of its own: a handler that saves would hold the group with it (see Toggle).
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const bar = useContext(toolbar);
  const barGroup = useContext(toolbarGroup);
  const initial = createMemo(() => untrack(() => [...(props.defaultValue ?? [])]));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  // `value` and `disabled` are often read from an answer that can fail (`value={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the group's.
  const safe: ToggleGroupProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    ["disabled"],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const current = createMemo(() => givenValue() ?? uncontrolled() ?? initial());
  const isPressed = createKeyTest(current);
  const isDisabled = createMemo(() => bar().disabled || barGroup().disabled || givenDisabled());
  const isMultiple = createMemo(() => latest(() => props.multiple) ?? false);
  const dir = createMemo(() => latest(() => props.orientation) ?? "horizontal");
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  createRovingFocus(
    createMemo(() => (bar().present ? undefined : element())),
    createMemo(() => ({ orientation: dir(), loop: latest(() => props.loopFocus) ?? true, tabStop: true })),
  );
  const shared = createFields(
    createMemo(() => ({
      present: true,
      disabled: isDisabled(),
      value: current(),
      isPressed: isPressed,
      setPressed: setPressed,
    })),
  );
  const value = createMemo(() => safe.value);
  const own = createMemo(() => ({
    role: "group",
    "data-orientation": dir(),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-multiple": isMultiple() ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "multiple",
        "disabled",
        "orientation",
        "loopFocus",
      ]),
    ),
  );
  return (
    <ToggleGroupProvider value={shared}>
      <div {...merged()}>{safe.children}</div>
    </ToggleGroupProvider>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const ToggleGroupProvider = toggleGroup;
