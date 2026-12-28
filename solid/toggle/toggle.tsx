// Generated from src/toggle/toggle.rx: change that.

import {
  action,
  createMemo,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createId, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import { type ButtonProps, type PartProps } from "../types.tsx";
import { button, gateButtonHandlers } from "../button/button.tsx";
import { toggleGroup, type ToggleGroupContext } from "../toggle-group/context.tsx";
import { toolbar, type ToolbarContext } from "../toolbar/context.tsx";

export type ToggleOptions = {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
  // What the toggle stands for in a toggle group's `value`. Give one to every toggle in a group.
  value?: string;
  // Pass false when the element playing the toggle isn't a <button>. Default: true.
  native?: boolean;
};

// A two-state button. In a toggle group the group owns the pressed state, and the toggle is one of its items;
// in a toolbar it is one of the toolbar's items.
export function toggle(
  group: Accessor<ToggleGroupContext>,
  bar: Accessor<ToolbarContext>,
  o: Accessor<ToggleOptions>,
): Accessor<PartProps> {
  // The owner's handler is called in a change of its own (`onFlush`), never in the one that updates this toggle: a
  // handler that saves (an action that awaits, or a write a loading question reads) holds its change until the
  // answer lands, and the toggle would be held with it.
  const notify = action(function* (next: boolean): Generator<unknown, void, any> {
    if (o().onPressedChange) {
      const report = o().onPressedChange;
      onFlush(() => {
        report!(next);
      });
    }
  });
  const press = action(function* (): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    const next = !isPressed();
    // The toggle's own handler is told before the group's.
    notify(next);
    if (group().present) {
      group().setPressed(key(), next);
    } else {
      setUncontrolled(next);
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal(untrack(() => o().defaultPressed ?? false));
  const fallbackValue = createId("toggle");
  const key = createMemo(() => latest(() => o().value) ?? fallbackValue);
  // `pressed` and `disabled` are often read from an answer that can fail (`pressed={setting}` with
  // `setting = await load()`): a failure there is the app's to show, in its `errored` region, not the toggle's.
  const safe: ToggleOptions = createSafeProps();
  guardProps(() => safe, o, ["pressed", "disabled"], ["disabled"]);
  const givenPressed = createMemo(() => safe.pressed);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const isPressed = createMemo(() =>
    group().present ? group().isPressed(key()) : (givenPressed() ?? uncontrolled()),
  );
  const isDisabled = createMemo(() => givenDisabled() || group().disabled);
  const composite = createMemo(() => group().present || bar().present);
  const own = button(
    createMemo(() => ({
      disabled: isDisabled(),
      native: latest(() => o().native) ?? true,
      composite: composite(),
    })),
  );
  return createMemo<PartProps>(() =>
    mergeProps(own(), {
      "aria-pressed": isPressed() ? "true" : "false",
      "data-pressed": isPressed() ? "" : undefined,
      "data-bisque-item": composite() ? "" : undefined,
      onClick: press,
    }),
  );
}

export type ToggleProps = {
  pressed?: boolean;
  // Default: false.
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
  value?: string;
} & Omit<ButtonProps, "value" | "disabled">;

export function Toggle(props: ToggleProps) {
  const safe: ToggleProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["pressed", "disabled"],
    ["disabled"],
  );
  const pressed = createMemo(() => safe.pressed);
  const defaultPressed = createMemo(() => safe.defaultPressed);
  const onPressedChange = createMemo(() => safe.onPressedChange);
  const value = createMemo(() => safe.value);
  const rest = omit(safe, "pressed", "defaultPressed", "onPressedChange", "disabled", "value", "children");
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const group = useContext(toggleGroup);
  const bar = useContext(toolbar);
  const own = toggle(
    group,
    bar,
    createMemo(() => ({
      pressed: pressed(),
      defaultPressed: latest(() => defaultPressed()),
      onPressedChange: onPressedChange(),
      disabled: givenDisabled(),
      value: latest(() => value()),
    })),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => givenDisabled() || group().disabled),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{safe.children}</button>;
}
