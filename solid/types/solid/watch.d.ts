// Generated from src: change that.

export { latest } from "../src/internal/impl/latest.ts";
/**
 * ReactiveScript's `effect (a, b) { … }`: runs `run` with the inputs after one of them has a different value, and what
 * it returned before the next run. `createEffect` alone also runs when a compute gave the same value again.
 */
export declare function watch<T extends readonly unknown[]>(inputs: () => T, run: (values: T) => unknown): void;
