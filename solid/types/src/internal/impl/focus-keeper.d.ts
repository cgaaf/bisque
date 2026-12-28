// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/** Whether focus is nowhere in particular: on the body, or on nothing. */
export declare function unfocused(doc: Document): boolean;
/**
 * Focuses `element` again when it is re-enabled, if it had focus when it was disabled and focus hasn't gone
 * anywhere since. For a container that disables what is inside it (a <fieldset>), the element inside it that had
 * focus gets it back.
 *
 * A native control that becomes `disabled` loses focus, in all three engines, and focus falls to the body. That is
 * what happens to a control an app disables while its save is out (`disabled={pending? setting}`): the person who
 * just pressed it would have to find it again to carry on. Keeping it focusable instead (`aria-disabled`) would
 * give up `:disabled` and native form behaviour, so focus is given back when the save ends. `readOnly` avoids the
 * question: a read-only control keeps focus throughout.
 */
export declare function createFocusKeeper(element: Accessor<MaybeElement>, disabled: Accessor<boolean>): void;
export {};
