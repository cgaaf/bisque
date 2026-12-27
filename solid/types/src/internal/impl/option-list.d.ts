// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type TextFilter } from "./text-match.ts";
type MaybeElement = HTMLElement | undefined;
export type OptionListOptions = {
    filter: TextFilter;
    /** Whether the best match is highlighted by itself. */
    autoHighlight: boolean;
    /** Whether the arrow keys go from the last option to the first. */
    loop: boolean;
    /**
     * Whether assistive technology is told of the highlight only once a person moves it: in a text someone writes, it
     * would otherwise talk over what they type.
     */
    quiet: boolean;
};
export type OptionListKeys = {
    /** Moves the highlight, or presses the highlighted option on Enter. Whether the key was used. */
    press: (event: KeyboardEvent) => boolean;
    /** Presses the highlighted option. Whether there was one. */
    choose: () => boolean;
    /** Presses the option with this value, also one that a search or another page hides. */
    run: (value: string) => void;
};
/**
 * Filters the options of `list` by `query` and moves a highlight among them from `field`. Returns how many options
 * match, and the keys. `onHighlight` is told the value of the highlighted option when it changes.
 */
export declare function createOptionList(field: Accessor<MaybeElement>, list: Accessor<MaybeElement>, query: Accessor<string>, options: Accessor<OptionListOptions>, onHighlight: (value: string | undefined) => void): [Accessor<number>, OptionListKeys];
export {};
