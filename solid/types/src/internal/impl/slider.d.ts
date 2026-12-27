// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type SliderOrientation = "horizontal" | "vertical";
export type SliderPointerReason = "track-press" | "drag";
/** What the pointer gesture reads from the slider, live. */
export type SliderPointerOptions = {
    values: number[];
    min: number;
    max: number;
    step: number;
    minStepsBetweenValues: number;
    orientation: SliderOrientation;
    disabled: boolean;
};
/** Whether a slider's value is a range (an array, one entry per thumb) rather than a single number. */
export declare function isRangeValue(value: number | readonly number[] | undefined): boolean;
/** The thumbs' values: clamped to [min, max] and, for a range, sorted ascending. */
export declare function sliderValues(value: number | readonly number[] | undefined, min: number, max: number): number[];
/** `value` formatted with `Intl.NumberFormat(locale, format)`. */
export declare function formatSliderValue(value: number, locale: string | string[] | undefined, format: Intl.NumberFormatOptions | undefined): string;
/** Where `value` sits in [min, max], 0 to 100. */
export declare function valueToPercent(value: number, min: number, max: number): number;
export declare function decimalPrecision(num: number): number;
/** The multiple of `step` from `min` nearest `value`, without floating-point noise. */
export declare function roundToStep(value: number, step: number, min: number): number;
/** Two values arrays hold the same numbers. */
export declare function sameValues(a: readonly number[], b: readonly number[]): boolean;
/** Every pair of neighbouring thumbs is at least `step * minStepsBetweenValues` apart. */
export declare function hasMinDistance(values: readonly number[], step: number, minStepsBetweenValues: number): boolean;
/** The values with thumb `index` moved to `value`, kept between its neighbours (keyboard and input changes). */
export declare function moveThumb(values: readonly number[], index: number, value: number, min: number, max: number): number[];
/**
 * The value a key gives thumb `index`, or null for a key the slider doesn't handle. Arrows move one step (Shift:
 * the large step), Page Up/Down the large step, Home/End to the bounds (or to the neighbouring thumb, less the
 * minimum distance).
 */
export declare function thumbKeyValue(key: string, shift: boolean, values: readonly number[], index: number, min: number, max: number, step: number, largeStep: number, minStepsBetweenValues: number): number | null;
/**
 * Thumb `index` moved to `next` by a pointer, pushing its neighbours ahead of it so they stay
 * `step * minStepsBetweenValues` apart. A pushed thumb returns towards where it started (`initial`) when the
 * pressed one moves back.
 */
export declare function pushThumbs(values: readonly number[], index: number, next: number, min: number, max: number, step: number, minStepsBetweenValues: number, initial?: readonly number[]): number[];
/** The value under a pointer at (x, y) over `control`, rounded to the step. Exported for tests. */
export declare function pointerValue(control: HTMLElement, x: number, y: number, vertical: boolean, min: number, max: number, step: number): number;
/**
 * Pointer dragging on a slider's control: a press on the track moves the nearest thumb there, a press on a thumb
 * grabs it where it was pressed, and moving the pointer drags it until release. `onChange` gets the new values
 * (a range thumb pushes its neighbours), `onCommit` the final ones on release if anything changed, and
 * `onDragging` brackets the gesture. Thumbs are found in the DOM by `data-bisque-slider-thumb` and `data-index`.
 */
export declare function createSliderPointer(control: Accessor<MaybeElement>, options: Accessor<SliderPointerOptions>, onChange: (values: number[], thumb: number, reason: SliderPointerReason) => void, onCommit: (values: number[], reason: SliderPointerReason) => void, onDragging: (dragging: boolean) => void): void;
export {};
