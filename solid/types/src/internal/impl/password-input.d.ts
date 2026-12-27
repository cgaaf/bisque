// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeInput = HTMLInputElement | undefined;
/**
 * Shows the text of `input` while `visible`, and calls `onHide` when it should be hidden again: its form is
 * submitted or reset, or the page is left (and may come back from the browser's cache on a shared computer).
 *
 * On a submit the input is a password field at once, before the browser reads the form: that is what makes it offer
 * to save the password, and keeps the text out of its autofill history. The document listens while the event is on
 * its way down, so a form's own handler finds the field that way too.
 *
 * Returns whether Caps Lock is on while the input has focus.
 */
export declare function createPasswordInput(input: Accessor<MaybeInput>, visible: Accessor<boolean>, onHide: () => void): Accessor<boolean>;
export {};
