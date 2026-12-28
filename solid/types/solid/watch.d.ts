// Generated from src: change that.

/**
 * ReactiveScript's `effect (a, b) { … }`: runs `run` with the inputs after one of them has a different value, and what
 * it returned before the next run. `createEffect` alone also runs when a compute gave the same value again.
 */
export declare function watch<T extends readonly unknown[]>(inputs: () => T, run: (values: T) => unknown): void;
/**
 * Solid's `latest`, for a value that can go away. `<Show>` and `<Match>` throw when what they give their children is
 * read once it is gone, and look past that for a `latest` that runs ahead of the screen, but not (Solid 2.0.6) for one
 * that is run again as part of the change that takes it away. Uncaught, that stops every update of the app. What reads
 * it goes with it when the change lands, so it is never shown the `undefined` it gets here.
 */
export declare function latest<T>(read: () => T): T;
