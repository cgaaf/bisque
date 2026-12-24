import { createEffect, createMemo, createRoot, createSignal, flush, isPending, latest } from "solid-js";
import { expect, test } from "vitest";
import { createSafeProps, guardProps } from "./impl/props.ts";

const settled = () => new Promise((resolve) => setTimeout(resolve, 5));

test("a guarded prop reads as undefined while its answer has failed, at first and later, and recovers", async () => {
  const seen: unknown[] = [];
  const refused = new Error("no");
  let answer: () => Promise<number> = () => Promise.reject(refused);
  const { ask, reader, stop } = createRoot((dispose) => {
    const [asked, setAsked] = createSignal(0);
    const saved = createMemo(() => (asked(), answer()));
    const props = {
      get value() {
        return saved();
      },
    };
    const safe = createSafeProps();
    guardProps(
      () => safe,
      () => props,
      ["value"],
      [],
    );
    const value = createMemo(() => (safe.value as number | undefined) ?? "none");
    createEffect(value, (now) => {
      seen.push(now);
    });
    return { ask: () => setAsked((n) => n + 1), reader: value, stop: dispose };
  });
  await settled();
  flush();
  expect(seen).toEqual(["none"]);

  answer = () => Promise.resolve(1);
  ask();
  await settled();
  expect(seen).toEqual(["none", 1]);

  // It fails after it was read once: the reader isn't marked failed with it.
  answer = () => Promise.reject(new Error("no again"));
  ask();
  flush();
  expect(isPending(reader)).toBe(true);
  expect(latest(reader)).toBe(1);
  await settled();
  expect(seen).toEqual(["none", 1, "none"]);
  expect(reader()).toBe("none");

  answer = () => Promise.resolve(2);
  ask();
  await settled();
  expect(seen).toEqual(["none", 1, "none", 2]);
  stop();
});

test("a prop that isn't guarded fails where it is read", () => {
  createRoot((dispose) => {
    const safe = createSafeProps();
    const props = {
      get other(): string {
        throw new Error("no");
      },
    };
    guardProps(
      () => safe,
      () => props,
      ["value"],
      [],
    );
    expect(() => safe.other).toThrow("no");
    expect(Object.keys(safe)).toEqual(["other"]);
    dispose();
  });
});
