// Generated from src/checkbox-group/context.rx: change that.

// Apart from checkbox-group.rx: a checkbox reads it without loading the group.
// Read optionally by CheckboxRoot: a box with a `value` inside a group is checked while the group's value holds it;
// a `parent` box checks or clears them all.
import { createContext, type Accessor } from "solid-js";

export type CheckboxGroupContext = {
  value: string[];
  // Whether a box is checked. A box asks this rather than searching `value`, so that a change runs
  // a few of them and not all.
  isChecked: (value: string) => boolean;
  // Every value a box in the group can have: what the parent box checks.
  allValues: string[];
  disabled: boolean;
  // Counts form resets, so every box is set back to the group's value after one.
  revision: number;
  setChecked: (value: string, checked: boolean) => void;
  // What pressing the parent box does: mixed, then all, then none, then the mixed selection again.
  pressParent: () => void;
};

export const checkboxGroup = createContext<Accessor<CheckboxGroupContext | undefined>>(() => undefined);
