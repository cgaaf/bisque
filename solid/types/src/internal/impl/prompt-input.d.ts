// Generated from src: change that.

import { type Accessor } from "solid-js";
/**
 * Whether a text is on its way, and what sends one. A failure comes with whether the prompt input is still there. The handler starts in a microtask and is waited for here, outside the
 * actions of `.rx`, for the reason `createSubmission` gives (./field.ts): the text field stays live meanwhile.
 */
export declare function createSending(): [
    Accessor<boolean>,
    (send: (text: string) => unknown, text: string, onError: (error: unknown, here: boolean) => void) => void
];
/** Whether people use the page by touch first: their keyboard is on the screen, and has no Shift+Enter. */
export declare function createTouchScreen(): Accessor<boolean>;
