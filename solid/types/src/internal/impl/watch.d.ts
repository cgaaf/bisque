// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Runs `run` when `value` changes, and what it returned before the next run and at the end.
 *
 * `createEffect` runs again whenever its compute does, the same value or not. For a value read off a component's state
 * object, which is rebuilt when any of its fields changes, that would tear listeners down and set them up again for
 * nothing. A memo in between stops it too, at the price of a reactive node per value in every part.
 */
export declare function watch<T>(value: Accessor<T>, run: (value: T) => (() => void) | void): void;
