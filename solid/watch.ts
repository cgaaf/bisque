import { createEffect, deep, untrack } from "solid-js";

export { latest } from "../src/internal/impl/latest.ts";

/** Whether two inputs say the same: equal, or plain objects and arrays whose contents are. */
function isSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  const proto = Object.getPrototypeOf(a);
  if (proto !== Object.getPrototypeOf(b)) return false;
  if (proto !== Object.prototype && proto !== null && proto !== Array.prototype) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && isSame(a[key as never], b[key as never]))
  );
}

/**
 * ReactiveScript's `effect (a, b) { … }`: runs `run` with the inputs after one of them has a different value, and what
 * it returned before the next run. `createEffect` alone also runs when a compute gave the same value again.
 */
export function watch<T extends readonly unknown[]>(inputs: () => T, run: (values: T) => unknown): void {
  let last: T | undefined;
  // Solid undoes the last run before this one, the same values or not. Then it has to be done again.
  let undone = false;
  createEffect(
    () =>
      inputs().map((value) =>
        value !== null && typeof value === "object" ? deep(value) : value,
      ) as unknown as T,
    {
      effect: (values) => {
        if (last && !undone && values.every((value, at) => isSame(value, last![at]))) return;
        last = values;
        undone = false;
        const undo = untrack(() => run(values));
        if (typeof undo !== "function") return;
        return () => {
          undone = true;
          untrack(undo as () => void);
        };
      },
      // What failed shows where it is read. The next answer runs this again.
      error: () => {
        last = undefined;
      },
    },
  );
}
