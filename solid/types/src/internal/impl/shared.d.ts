// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Runs what makes a computation under an owner made here, whichever computation asks for it first. From no owner, as the
 * one asking may have been made this way too, and Solid warns of a computation that adds to its own ancestor.
 */
export declare function createOwned(): <T>(make: () => T) => T;
/**
 * `whole`, an object rebuilt on every change of any of its fields, as one object that stays the same and whose fields
 * are each read on their own. Provided as a context, a change of one field then runs only the parts that read that
 * field; given the rebuilt object, every part would run on every change.
 */
export declare function createFields<T extends object>(whole: Accessor<T>): Accessor<T>;
/**
 * Whether a key is one of `keys`, for a list whose every row asks. The keys are sorted into groups, and a row listens
 * to its key's group: selecting one of 2,000 rows runs the 30 or so in its group, and not 2,000.
 *
 * Solid's own answer is a store with a field per key (`createProjection`), which runs the one row. But a store holds a
 * value back until a request that depends on it lands also for a reader that passed it on through `latest`
 * (select.async.browser.test.ts), and memos don't.
 */
export declare function createKeyTest(keys: Accessor<readonly string[]>): (key: string) => boolean;
