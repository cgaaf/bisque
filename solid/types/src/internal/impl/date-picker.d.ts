// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { PartProps } from "./types.ts";
/**
 * `mergeProps(internal, external)` without reading `external.children`. A part that renders a providing part of
 * another family (Date Field's root) with the consumer's children must not read them before that part's
 * provision exists: reading `children` builds them, and they would find no context. Every other attribute merges
 * as `mergeProps` does (handlers and refs both run, classes join, styles merge, otherwise the consumer wins).
 */
export declare function mergeOuterProps(internal: object, external: object | undefined): PartProps;
/**
 * The validity of a range's two hidden inputs, for a Field (which reads one input, the start) and for the browser.
 * The end input gets `endMessage` as its custom validity; the start input gets `startMessage`, else the end input's
 * own message when the end is invalid (natively too: `rangeOverflow` beyond `max`), so a Field around the range
 * sees either side's problem. `key` is anything that changes when the inputs' values or constraints do: it re-runs
 * the check after they are written.
 */
export declare function createRangeValidity(start: Accessor<HTMLInputElement | undefined>, end: Accessor<HTMLInputElement | undefined>, startMessage: Accessor<string>, endMessage: Accessor<string>, key: Accessor<string>): void;
/**
 * Puts focus back on `trigger` when the popup closes with focus still inside it. An engine restores focus itself
 * when a popover that had focus is hidden, to the element that had focus when it was shown; WebKit doesn't focus a
 * button that is pressed, so after a press opened the popup that element is the body, and focus is left on the
 * hidden popup (Escape, then nothing focused). A close that already moved focus elsewhere (a press outside on a
 * focusable element, or the engine's own restore) is left alone.
 */
export declare function createFocusReturn(popup: Accessor<HTMLElement | undefined>, trigger: Accessor<HTMLElement | undefined>, open: Accessor<boolean>): void;
/**
 * Runs `run` in a task of its own, after the tasks already queued. A picker's form reset uses it to apply its value
 * after the field's and the calendar's own reset handlers (each a task queued by the same `reset` event) have
 * written their hidden inputs back: applied before them, the calendar re-applies an unchanged value over the
 * input the browser had just emptied (UNCOMMITTED_INPUT_OVERWRITTEN).
 */
export declare function afterOtherResets(run: () => void): void;
