// What many rows read must run only the rows a change is for (./impl/shared.ts).
import * as fc from "fast-check";
import { createEffect, createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { createFields, createKeyTest } from "./impl/shared.ts";

/** Runs `change`, then says which of the effects made by `watch` ran, by name. */
function runsOf(watch: (note: (name: string, read: () => unknown) => void) => void) {
  const ran: string[] = [];
  const dispose = createRoot((end) => {
    watch((name, read) =>
      createEffect(read, () => {
        ran.push(name);
      }),
    );
    return end;
  });
  flush();
  return {
    after(change: () => void) {
      ran.length = 0;
      change();
      flush();
      return ran.toSorted();
    },
    dispose,
  };
}

test("a change runs few of the rows", () => {
  const keys = Array.from({ length: 2000 }, (_, index) => `row-${index}`);
  const [selected, setSelected] = createSignal(keys.filter((_, index) => index % 2 === 0));
  const runs = runsOf((note) => {
    const has = createKeyTest(selected);
    for (const key of keys) note(key, () => has(key));
  });
  const ran = runs.after(() => setSelected((now) => [...now, "row-7"]));
  expect(ran.includes("row-7")).toBe(true);
  expect(ran.length).toBeLessThan(100);
  expect(runs.after(() => setSelected((now) => now.toReversed()))).toEqual([]);
  runs.dispose();
});

test("the answer is whether the key is in the list, after any changes", async () => {
  // Names every object has are keys like any other.
  const keys = ["a", "b", "c", "constructor", "toString", "__proto__", "", "0"];
  await fc.assert(
    fc.property(fc.array(fc.array(fc.constantFrom(...keys)), { maxLength: 8 }), (changes) => {
      const [selected, setSelected] = createSignal<string[]>([]);
      const [has, dispose] = createRoot((end) => [createKeyTest(selected), end] as const);
      for (const next of changes) {
        setSelected(next);
        flush();
        expect(keys.filter((key) => has(key))).toEqual(keys.filter((key) => next.includes(key)));
      }
      dispose();
    }),
  );
});

test("a change of one field runs only what reads that field", () => {
  const [open, setOpen] = createSignal(false);
  const [active, setActive] = createSignal("a");
  let given!: object;
  const runs = runsOf((note) => {
    const fields = createFields(() => ({ open: open(), active: active() }));
    given = fields();
    note("open", () => fields().open);
    note("active", () => fields().active);
    note("whole", () => ({ ...fields() }));
    note("same", () => fields() === given);
  });
  expect(runs.after(() => setActive("b"))).toEqual(["active", "whole"]);
  expect(runs.after(() => setOpen(true))).toEqual(["open", "whole"]);
  expect(given).toEqual({ open: true, active: "b" });
  runs.dispose();
});
