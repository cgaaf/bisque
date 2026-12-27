// Generated from src: change that.

import type { Token } from "./token-text.ts";
export type TextEditor = {
    /** The text before the caret, or undefined without one: no focus, or a selection. A token reads as U+FFFC. */
    before: () => string | undefined;
    /** The character after the caret. */
    after: () => string;
    /** Puts the caret at the end of what is selected. */
    leaveSelection: () => void;
    /** Where the character `back` places before the caret is, from the corner of the element's border box. */
    boxAt: (back: number) => {
        x: number;
        y: number;
        height: number;
    };
    /**
     * Puts `content` in the place of the `back` characters before the caret, as one step to undo. A `token` goes before
     * it where the field takes tokens, and is left out where it doesn't. Focus may be elsewhere by then, such as in a
     * dialog that an item opened: commands go where focus is, so the text is written then, which can't be undone.
     */
    replace: (back: number, content: string, token?: Token) => void;
    /** Whether the field takes tokens. */
    tokens: boolean;
};
export declare function tokenElement({ type, value, label }: Token): HTMLElement;
/** The caret as a place between nodes or in a text, if it is in `element`. */
export declare function caretIn(element: HTMLElement): Range | undefined;
/**
 * Writes `content` over the selection of an element whose text is plain. Its tokens are elements, which the browser
 * inserts only where rich text may be written, so it is that for a moment. Undo knows nothing of the attribute.
 */
export declare function insertContent(element: HTMLElement, content: readonly (string | Token)[]): void;
/** The text of a token input before and after the caret, if it is in it. A token reads as U+FFFC. */
export declare function textAround(element: HTMLElement): [before: string, after: string] | undefined;
/** Puts the caret so that `length` characters are after it. */
export declare function placeCaret(element: HTMLElement, length: number): void;
/** The editor of a text field, or of a token input. */
export declare const editorOf: (element: HTMLElement) => TextEditor;
