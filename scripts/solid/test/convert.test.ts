// What the conversion has to get right and no component of the library shows.
import { createRoot, createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { convert } from "../convert.ts";
import { loadModules } from "../rx/modules.ts";
import { watch } from "../../../solid/watch.ts";

const solid = (source: string) => {
  const read = (file: string) => (file === "/a.rx" ? source : undefined);
  return convert(loadModules("/a.rx", read), "/a.rx", source, { helper: "./watch.ts" }).code;
};

test("an equation comes after what the function it calls reads", () => {
  const code = solid(`export component A(props: { a: number }) {
  total = plus(1)
  fn plus(n: number): number => n + base
  base = props.a * 2
  <p>{total}{base}</p>
}`);
  expect(code.indexOf("const base")).toBeGreaterThan(-1);
  expect(code.indexOf("const base")).toBeLessThan(code.indexOf("const total"));
});

test("a function's own names are not the equations of the same name", () => {
  const code = solid(`export component A() {
  total = plus(1)
  base = total * 2
  fn plus(base: number): number => base + 1
  <p>{total}{base}</p>
}`);
  expect(code.indexOf("const total")).toBeLessThan(code.indexOf("const base"));
});

test("a condition on what kind an item is stays one TypeScript follows", () => {
  const code = solid(`export component A(props: { xs: ({ type: "a", n: number } | { type: "b" })[] }) {
  {for x in props.xs { {if x.type == "a" { <p>{x.n}</p> } else { <hr /> }} }}
}`);
  expect(code).toContain('x.type === "a"');
  expect(code).not.toContain("<Show");
});

test("a write that changes the draft it is given is one to a store", () => {
  const code = solid(`export component A() {
  source xs: number[] := []
  action add(x: number) { xs := v => { if (x == 0) { return } v.push(x) } }
  <button onClick={() => { add(1) }}>{xs.length}</button>
}`);
  expect(code).toContain("createStore");
});

test("a computed class beside a <style> is refused, as its name would not be the scoped one", () => {
  const source = `export component A({ open }: { open: boolean }) {
  <style>.open { color: red }</style>
  <p class="open">Text</p>
}`;
  expect(solid(source)).toContain('styles["open"]');
  for (const computed of ['{open ? "open" : ""}', "{{ open: open }}", "{`open ${open}`}"])
    expect(() => solid(source.replace('"open"', computed))).toThrow("class map");
});

test("an effect whose inputs come out the same stays set up", () => {
  const [row, setRow] = createSignal({ id: "a" });
  const active = new Set<string>();
  const run = vi.fn<([id]: readonly [string]) => () => void>(([id]) => {
    active.add(id);
    return () => active.delete(id);
  });
  const dispose = createRoot((end) => {
    watch(() => [row().id] as const, run);
    return end;
  });
  flush();
  setRow({ id: "a" });
  flush();
  expect([...active]).toEqual(["a"]);
  setRow({ id: "b" });
  flush();
  expect([...active]).toEqual(["b"]);
  dispose();
  expect(active.size).toBe(0);
});
