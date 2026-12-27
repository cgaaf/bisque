// Generated from src: change that.

import { type Accessor } from "solid-js";
/** `state` is how the app marked the step: `disabled`, `completed` or neither. */
export type StepEntry = {
    value: string;
    state: string;
};
/**
 * The steps in `list`, in the order they have there. They are read from the elements, outside the flush that changes
 * them: a step that registered from an effect would make its readers run twice (`EFFECT_RELAY_TEAR`), and one
 * removed with its `for` row couldn't unregister with an action. Steps of a stepper nested in a step are left out.
 */
export declare function createSteps(list: Accessor<HTMLElement | undefined>): Accessor<StepEntry[]>;
