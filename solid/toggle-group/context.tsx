// Generated from src/toggle-group/context.rx: change that.

// Apart from toggle-group.rx: a toggle reads it without loading the group.
// `present` is false outside a group: a toggle reads this context with or without one.
import { createContext, type Accessor } from "solid-js";

export type ToggleGroupContext = {
  present: boolean;
  disabled: boolean;
  value: string[];
  // Whether a toggle is pressed. A toggle asks this rather than searching `value`, so that a change runs
  // a few of them and not all.
  isPressed: (value: string) => boolean;
  setPressed: (value: string, pressed: boolean) => void;
};

function ignorePress(value: string, pressed: boolean): void {
  return undefined;
}

function neverPressed(value: string): boolean {
  return false;
}

export const toggleGroup = createContext<Accessor<ToggleGroupContext>>(() => ({
  present: false,
  disabled: false,
  value: [],
  isPressed: neverPressed,
  setPressed: ignorePress,
}));
