// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Selects the option of `value` in a native <select>, and answers the value the select has: `undefined` until it
 * has an option.
 *
 * A <select> has no value of its own, only a selected option. So a value whose option isn't there yet can't be set,
 * and when options are added, removed or given another value the browser picks one itself (usually the first).
 * The value is therefore set again after every change of the options, before the next paint. While no option has
 * the value the select shows nothing, rather than an option nobody chose. With `value` undefined the browser's own
 * choice stands.
 *
 * It is also set again after a choice, once the choice's changes have all run, for an owner that refused it or
 * hasn't taken it yet; and when `revision` changes, after a form reset.
 */
export declare function createSelectValue(element: Accessor<HTMLSelectElement | undefined>, value: Accessor<string | undefined>, revision: Accessor<number>): Accessor<string | undefined>;
