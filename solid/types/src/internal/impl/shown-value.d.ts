// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Writes `text` in an input when it changes, and again after each `revision`: the input holds what is dragged or typed
 * until then, which the component may not have taken.
 */
export declare function createShownValue(input: Accessor<HTMLInputElement | undefined>, text: Accessor<string>, revision: Accessor<number>): void;
export declare function showValue(input: HTMLInputElement | undefined, text: string): void;
