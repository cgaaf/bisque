// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
type Locale = string | string[] | undefined;
type Format = Intl.NumberFormatOptions | undefined;
/** `value` formatted for display, "" for no value. */
export declare function formatNumberValue(value: number | null | undefined, locale: Locale, format: Format): string;
/**
 * The number typed in `text`, read with `locale`'s separators and digits and `format`'s labels (currency, unit,
 * percent). Null when there is no finite number in it.
 */
export declare function parseNumberText(text: string, locale: Locale, format: Format): number | null;
/**
 * Whether every character of `text` may appear in a number typed for this locale and format: digits, the
 * separators, signs (minus only when `allowNegative`), percent signs and the format's labels.
 */
export declare function isNumberText(text: string, locale: Locale, format: Format, allowNegative: boolean): boolean;
/** `value` without binary noise (`0.1 + 0.2`), and rounded as `format` rounds it when it says how. */
export declare function removeFloatNoise(value: number, format: Format): number;
/**
 * The value a change leads to. A step (`step` is the signed amount moved) snaps to a multiple of the step from
 * `min` (or 0) when `snapOnStep`: directionally, or to the nearest for a small step. Then it is clamped to
 * [min, max] when `clamp`, and cleaned of float noise.
 */
export declare function validateNumber(value: number | null, step: number | undefined, min: number | undefined, max: number | undefined, format: Format, snapOnStep: boolean, small: boolean, clamp: boolean): number | null;
/** Whether `element` has focus. */
export declare function isFocused(element: MaybeElement): boolean;
/** Focuses the input with the caret at the end of its text. */
export declare function focusInputEnd(element: HTMLInputElement | undefined): void;
/** Puts `text` back in the input after a change the field rejected (Solid writes `value` only when it changes). */
export declare function restoreInputText(element: HTMLInputElement, text: string): void;
export type PressAndHold = {
    /** On pointerdown. A mouse press has already stepped once: holding repeats it. A touch steps once confirmed. */
    press: (event: PointerEvent) => void;
    release: (event: PointerEvent) => void;
    move: (event: PointerEvent) => void;
    enter: (event: MouseEvent) => void;
    leave: () => void;
    /** Whether a click follows a press that already stepped (keyboard and assistive clicks have `detail` 0). */
    skipClick: (event: MouseEvent) => boolean;
};
/**
 * Repeats `tick` while a stepper button is held: after 400ms, every 60ms, until release or until `disabled`
 * (a stepper is disabled at its bound). `onStop` runs on every release that followed a press.
 */
export declare function createPressAndHold(disabled: Accessor<boolean>, tick: (event: MouseEvent) => void, onStop: (event: PointerEvent) => void): PressAndHold;
export type ScrubOptions = {
    enabled: boolean;
    direction: "horizontal" | "vertical";
    pixelSensitivity: number;
    teleportDistance: number | undefined;
};
export type ScrubState = {
    scrubbing: boolean;
    /** The virtual cursor's position, in px from the viewport's top left (its top-left corner). */
    x: number;
    y: number;
    /** Whether a virtual cursor should show: not for touch, and not when the browser refused the pointer lock. */
    cursor: boolean;
};
/**
 * Scrubbing: press `area` and move the pointer to change the value. The pointer is locked (hidden) while
 * scrubbing, and a virtual cursor (`cursor`) wraps around the viewport (shrunk to `teleportDistance` px around
 * the area, if given). `onStep(delta)` gets the distance moved, in px, each time it passes `pixelSensitivity`;
 * `onEnd` runs on release.
 */
export declare function createScrub(area: Accessor<MaybeElement>, cursor: Accessor<MaybeElement>, options: Accessor<ScrubOptions>, onScrubbing: (scrubbing: boolean) => void, onStep: (delta: number, event: PointerEvent) => void, onEnd: (event: PointerEvent) => void): ScrubState;
export {};
