// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Follows the turns in `viewport`. It opens at its end. A turn that is added at the end later was asked for by the
 * person: it goes to the top, where its reply can grow below it without anything moving, and nothing scrolls after that.
 *
 * Returns the turn that was added last, by the id in its attribute; whether the end of what is said is in view; and what
 * goes there.
 */
export declare function createConversation(viewport: Accessor<HTMLElement | undefined>): [Accessor<string | undefined>, Accessor<boolean>, () => void];
