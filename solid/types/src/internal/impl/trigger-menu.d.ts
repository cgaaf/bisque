// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { Token } from "./token-text.ts";
import { type Trigger } from "./trigger-match.ts";
type MaybeElement = HTMLElement | undefined;
export type TriggerMatch = {
    open: boolean;
    /** The trigger, and what is typed after it. They stay when it closes, for the menu that animates out. */
    char: string;
    query: string;
    /** The trigger's place, from the corner of the field's border box. */
    x: number;
    y: number;
    height: number;
};
export type TriggerMenuActions = {
    /** Closes the menu until another trigger is typed. */
    dismiss: () => void;
    /** Puts `text` in the place of the trigger and what is typed after it. `then` runs once it is there. */
    insert: (text: string, then: () => void) => void;
    /** Puts an item there: a token of `type` where the field takes tokens, else the trigger and the label. A space
     * follows it, unless there is one. */
    insertItem: (item: Token, then: () => void) => void;
    /** Types the trigger at the caret. */
    start: (char: string) => void;
};
/**
 * Follows what is typed in `field`. Only typing opens the menu: a caret that comes back to a name chosen earlier
 * doesn't. `onChange` is told the trigger and the query when they change, and undefined when the menu closes.
 */
export declare function createTriggerMatch(field: Accessor<MaybeElement>, triggers: Accessor<readonly Trigger[]>, onChange: (match: {
    char: string;
    query: string;
} | undefined) => void): [Accessor<TriggerMatch>, TriggerMenuActions];
export {};
