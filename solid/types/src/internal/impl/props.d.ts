// Generated from src: change that.

import { type Accessor } from "solid-js";
import type { PartProps } from "./types.ts";
/** Any props object: a part's own, or the typed attributes a consumer passed. */
type Source = object | undefined;
/**
 * Called from a consumer's handler to stop the part's own handler for the same event, e.g. keep a menu open on an
 * item click. The consumer's handlers always run first.
 */
export declare function preventDefaultBehavior(event: Event): void;
/**
 * Merges a part's own props (`internal`) with the ones the consumer passed (`external`):
 * - event handlers both run, the consumer's first (it can call `preventDefaultBehavior(event)`);
 * - `ref` callbacks both run;
 * - `class` values are joined, `style` declarations are merged (objects or strings);
 * - for anything else the consumer wins, unless it passed `undefined`.
 *
 * `children` is left out: a part renders them itself, and a popup only once it opens, so they mustn't be read here.
 *
 * It reads every other field when called, so an equation `p = mergeProps(own, rest)` re-runs when any of them changes.
 *
 * `any`, as ./props.d.rx says: a component whose props include required ones takes it too.
 */
export declare function mergeProps(internal: Source, external: Source): any;
/**
 * `mergeProps` without the consumer's props named in `except`: the ones the part gives a meaning of its own. It is
 * much cheaper than taking them out with `{ value, …, ...rest } = props`, where the compiler makes a memo of every
 * name and a proxy of the rest.
 */
export declare function mergePropsExcept(internal: Source, external: Source, except: string[]): PartProps;
/**
 * The consumer's props without their event handlers while `disabled` is true. A consumer's handler runs before the
 * part's own, so a disabled part that is not a native control drops them instead: `onClick` on a disabled menu
 * item must not fire.
 */
export declare function withoutHandlers(external: Source, disabled: boolean): Source;
/**
 * Wraps a part's element setter so it runs once per element.
 *
 * A `ref` that sits in a props object is applied again whenever that object is recomputed (another attribute
 * changed). Only the first application counts as a ref callback; a later one runs inside a computation, where
 * calling an action is an error (`ACTION_CALLED_IN_OWNED_SCOPE`). The same element again is therefore ignored.
 */
export declare function createRef<E extends Element>(set: (element: E) => void): (element: E) => void;
/**
 * An element of the component, and the `ref` that says which. Not written by an action, as `createRef`'s is: one that
 * runs while the page is being built below a context ends the build's own change early, and an app's `onSettled` around
 * it then runs before its elements are in the page (Solid 2.0.6). A page of buttons is also built without one for each.
 * An element whose own props depend on it (a size read from it) still takes `createRef`: Solid warns of the loop here.
 */
export declare function createElement<E extends HTMLElement = HTMLElement>(): [
    Accessor<E | undefined>,
    (element: E) => void
];
export declare const createInputElement: () => [Accessor<HTMLInputElement | undefined>, (element: HTMLInputElement) => void];
export declare const createDialogElement: () => [Accessor<HTMLDialogElement | undefined>, (element: HTMLDialogElement) => void];
/** A document-unique id for wiring ARIA relationships (`aria-controls`, `aria-labelledby`). */
export declare function createId(prefix: string): string;
/**
 * Stands in for a part's props, reading as `undefined` each prop named to `guardProps` while it has failed:
 *
 *   safe: SwitchRootProps = createSafeProps()
 *   _safe = guardProps(safe, props, ["checked", "disabled"], ["disabled"])
 *   givenDisabled = latest safe.disabled ?? false
 *
 * An app often passes a prop from an answer that can fail (`checked={saved}` with `saved = await load()`). That
 * failure is the app's to show, in its `errored` region; it must not take down the part, or an action of the part
 * that reads the prop. Every other prop still fails where it is read, and one that is loading still waits.
 *
 * Each guarded prop is read through an error boundary, the mechanism behind `<Errored>`. A `try` around the read
 * looks the same and isn't: Solid marks a reader failed along with what it read, whatever the reader caught.
 *
 * A guarded prop the part reads with `latest` is also named in `ahead`: `latest` has to look past the boundary, to
 * what the app wrote. Around the boundary alone it shows an app's older guess when two overlap
 * (`guess code := next` on every keystroke, and the first save ends).
 *
 * ReactiveScript 0.4 catches only on an `await`, so this can't be written in `.rx`. It also takes the result of a
 * call to fail when an argument can: hence two calls, and a part merges the consumer's attributes from `safe` too. The compiler therefore doesn't see that one of those other attributes can fail.
 */
export declare function createSafeProps(): any;
/** Gives `safe`, from `createSafeProps`, the props it stands for. Call it right after. */
export declare function guardProps(safe: Accessor<any>, props: Accessor<any>, guarded: string[], ahead: string[]): void;
export {};
