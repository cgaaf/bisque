// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type Token } from "./token-text.ts";
export type { Token } from "./token-text.ts";
export { formatToken, formatTokens, parseTokens } from "./token-text.ts";
type MaybeElement = HTMLElement | undefined;
/**
 * Shows `value` in `element`, and tells `onChange` the text after each edit. A value that comes from outside replaces
 * the content, and what could be undone with it.
 */
export declare function createTokenInput(element: Accessor<MaybeElement>, value: Accessor<string>, onChange: (value: string) => void): void;
/** Puts a token at the caret of a TokenInput's element, or at its end, with a space after it. Undo takes it back. */
export declare function insertToken(element: HTMLElement, token: Token): void;
