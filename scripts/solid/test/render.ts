// Stands in for src/test/render.ts.
import { createComponent, render as renderTo } from "@solidjs/web";
import { flush, type Component } from "solid-js";

export function render(fixture: Component, root: HTMLElement): () => void {
  const dispose = renderTo(() => createComponent(fixture, {}), root);
  flush();
  return dispose;
}

export { flush };
