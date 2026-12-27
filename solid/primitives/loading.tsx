// Generated from src/primitives/loading.rx: change that.

// When to ask a server for a list: after a pause in typing, and when its end comes near. The asking itself, and
// dropping an answer that is out of date, is the language's (`results = await search(settled)`).
import { action, createMemo, createSignal, type Accessor } from "solid-js";
import { createDebounced as createDebouncedText, createInView } from "../../src/internal/impl/loading.ts";
import { createRef } from "../../src/internal/impl/props.ts";
import { type PartProps } from "../types.tsx";

export type LoadMoreHandler = () => void;

// `text`, once it hasn't changed for `delay` ms.
export function createDebounced(text: Accessor<string>, delay: Accessor<number>): Accessor<string> {
  const settled = createDebouncedText(text, delay);
  return settled;
}

// Spread the result on an element after the last row. `load` is called when it comes near the view, and again
// after each time `enabled` has been false: pass whether there is more and nothing is on its way.
export function createLoadMore(enabled: Accessor<boolean>, load: LoadMoreHandler): Accessor<PartProps> {
  const writeElement = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(next);
  });
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  createInView(element, enabled, load);
  return createMemo<PartProps>(() => ({ ref: setElement }));
}
