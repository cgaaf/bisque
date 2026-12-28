// Prop helpers for parts. `.rx` spreads are last-wins, so a consumer's `onClick` or `ref` would replace a part's
// own: `mergeProps` is what lets both run.

import { $PROXY, createSignal, untrack, type Accessor } from "solid-js";
import { latest } from "./latest.ts";
import { createErrorBoundary } from "solid-js/internal";
import { createOwned } from "./shared.ts";
import type { PartProps } from "./types.ts";

type Props = Record<string, unknown>;
/** Any props object: a part's own, or the typed attributes a consumer passed. */
type Source = object | undefined;
type Handler = (...args: unknown[]) => unknown;

const PREVENTED = Symbol("bisque.prevented");

/**
 * Called from a consumer's handler to stop the part's own handler for the same event, e.g. keep a menu open on an
 * item click. The consumer's handlers always run first.
 */
export function preventDefaultBehavior(event: Event): void {
  (event as unknown as Record<symbol, boolean>)[PREVENTED] = true;
}

function isHandler(key: string): boolean {
  return key.length > 2 && key.startsWith("on") && key[2] === key[2].toUpperCase();
}

function chain(internal: Handler, external: Handler): Handler {
  return (...args) => {
    external(...args);
    const event = args[0] as Record<symbol, boolean> | undefined;
    if (event && typeof event === "object" && event[PREVENTED]) return;
    internal(...args);
  };
}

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
// oxlint-disable-next-line typescript/no-explicit-any
export function mergeProps(internal: Source, external: Source): any {
  return mergePropsExcept(internal, external, []);
}

/**
 * `mergeProps` without the consumer's props named in `except`: the ones the part gives a meaning of its own. It is
 * much cheaper than taking them out with `{ value, …, ...rest } = props`, where the compiler makes a memo of every
 * name and a proxy of the rest.
 */
export function mergePropsExcept(internal: Source, external: Source, except: string[]): PartProps {
  const out: Props = { ...internal };
  if (!external) return out;
  const given = external as Props;
  for (const key of Object.keys(given)) {
    if (key === "children" || except.includes(key)) continue;
    const theirs = given[key];
    if (theirs === undefined) continue;
    const ours = out[key];
    if (ours === undefined) out[key] = theirs;
    else if (key === "ref") out[key] = composeRefs(ours as Handler, theirs as Handler);
    else if (isHandler(key) && typeof ours === "function" && typeof theirs === "function") {
      out[key] = chain(ours as Handler, theirs as Handler);
    } else if (key === "class") out[key] = [ours, theirs];
    else if (key === "style") out[key] = mergeStyles(ours, theirs);
    else out[key] = theirs;
  }
  return out;
}

/**
 * The consumer's props without their event handlers while `disabled` is true. A consumer's handler runs before the
 * part's own, so a disabled part that is not a native control drops them instead: `onClick` on a disabled menu
 * item must not fire.
 */
export function withoutHandlers(external: Source, disabled: boolean): Source {
  if (!disabled || !external) return external;
  const given = external as Props;
  const out: Props = {};
  for (const key of Object.keys(given)) if (key !== "children" && !isHandler(key)) out[key] = given[key];
  return out;
}

const cssText = (style: unknown): string =>
  typeof style === "string"
    ? style
    : Object.entries(style as Record<string, unknown>)
        .filter(([, value]) => value !== undefined && value !== null && value !== false)
        .map(([property, value]) => `${property}: ${String(value)}`)
        .join("; ");

/** The part's declarations, then the consumer's, which win. A style may be an object or a string. */
function mergeStyles(ours: unknown, theirs: unknown): unknown {
  if (typeof ours === "object" && typeof theirs === "object") return { ...ours, ...theirs };
  return `${cssText(ours)}; ${cssText(theirs)}`;
}

function composeRefs(a: Handler, b: Handler): Handler {
  return (element) => {
    a(element);
    b(element);
  };
}

/**
 * Wraps a part's element setter so it runs once per element.
 *
 * A `ref` that sits in a props object is applied again whenever that object is recomputed (another attribute
 * changed). Only the first application counts as a ref callback; a later one runs inside a computation, where
 * calling an action is an error (`ACTION_CALLED_IN_OWNED_SCOPE`). The same element again is therefore ignored.
 */
export function createRef<E extends Element>(set: (element: E) => void): (element: E) => void {
  let current: E | undefined;
  return (element) => {
    if (element === current) return;
    current = element;
    set(element);
  };
}

/**
 * An element of the component, and the `ref` that says which. Not written by an action, as `createRef`'s is: one that
 * runs while the page is being built below a context ends the build's own change early, and an app's `onSettled` around
 * it then runs before its elements are in the page (Solid 2.0.6). A page of buttons is also built without one for each.
 * An element whose own props depend on it (a size read from it) still takes `createRef`: Solid warns of the loop here.
 */
export function createElement<E extends HTMLElement = HTMLElement>(): [
  Accessor<E | undefined>,
  (element: E) => void,
] {
  const [element, setElement] = createSignal<E | undefined>(undefined, { ownedWrite: true });
  return [element, (next) => void setElement(() => next)];
}
export const createInputElement = createElement<HTMLInputElement>;
export const createDialogElement = createElement<HTMLDialogElement>;

let nextId = 0;

/** A document-unique id for wiring ARIA relationships (`aria-controls`, `aria-labelledby`). */
export function createId(prefix: string): string {
  nextId += 1;
  return `bisque-${prefix}-${nextId}`;
}

const BIND = Symbol("bisque.bind");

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
export function createSafeProps(): any {
  let props: Accessor<Props> | undefined;
  // How to guard each guarded prop. A boundary is three reactive nodes, so a prop the app never passes gets none: it is
  // made when the prop is first there, which for a spread can be later.
  const guards = new Map<PropertyKey, () => Accessor<unknown>>();
  const made = new Map<PropertyKey, Accessor<unknown>>();
  const read = (key: PropertyKey) => {
    if (!props) throw new Error("Bisque: createSafeProps() is read before guardProps(…).");
    const guard = guards.get(key);
    if (!guard) return Reflect.get(props(), key);
    let value = made.get(key);
    if (!value) {
      if (!Reflect.has(props(), key)) return undefined;
      made.set(key, (value = guard()));
    }
    return value();
  };
  return new Proxy<Record<PropertyKey, unknown>>(
    {},
    {
      get(_, key, proxy) {
        if (key === BIND) {
          return (next: Accessor<Props>, keys: string[], ahead: string[]) => {
            props = next;
            const owned = createOwned();
            for (const name of keys) {
              const value = () => Reflect.get(next(), name);
              const guarded = ahead.includes(name) ? () => latest(value) : value;
              guards.set(name, () =>
                untrack(() => owned(() => createErrorBoundary(guarded, () => undefined))),
              );
            }
          };
        }
        // Solid asks a value whether it is one of its own proxies, and reads those by their insides.
        if (typeof key === "symbol") return key === $PROXY ? proxy : undefined;
        return read(key);
      },
      has: (_, key) => key === $PROXY || (props !== undefined && Reflect.has(props(), key)),
      ownKeys: () => (props ? Reflect.ownKeys(props()) : []),
      getOwnPropertyDescriptor(_, key) {
        const own = props && Reflect.getOwnPropertyDescriptor(props(), key);
        return own && { configurable: true, enumerable: own.enumerable, get: () => read(key) };
      },
    },
  );
}

/** Gives `safe`, from `createSafeProps`, the props it stands for. Call it right after. */
export function guardProps(
  safe: Accessor<any>,
  props: Accessor<any>,
  guarded: string[],
  ahead: string[],
): void {
  untrack(safe)[BIND](props, guarded, ahead);
}
