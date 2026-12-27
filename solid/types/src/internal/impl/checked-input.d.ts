// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeInput = HTMLInputElement | undefined;
/**
 * Shows `checked` and `indeterminate` on a native checkbox or radio, and puts them back after the browser changes
 * the input on its own.
 *
 * A press toggles the input before any handler runs; the component then decides what it shows. That decision can
 * take more than one change: the component's own, then the owner's `onCheckedChange` in a change of its own, where
 * it may guess the new state (optimistic), write it, refuse it, or start a save and write it later. Writing the
 * state back in the component's change would show the old state for an instant before an optimistic owner's guess
 * lands. So the input is set back once, after the press's changes have all run (a microtask after `change`, before
 * the next paint), to whatever the state is then. A radio is set back after a change anywhere in its group: the
 * browser unchecked it without telling it.
 *
 * `revision` re-applies the state when it changes: after a form reset, which changes the inputs without a `change`.
 */
export declare function createCheckedInput(element: Accessor<MaybeInput>, checked: Accessor<boolean>, indeterminate: Accessor<boolean>, revision: Accessor<number>): void;
export {};
