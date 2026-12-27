// Keeping a native range, number or text input showing its component's value. `../shown-value.d.rx` declares how `.rx`
// may call it.
import { createEffect, type Accessor } from "solid-js";

/**
 * Writes `text` in an input when it changes, and again after each `revision`: the input holds what is dragged or typed
 * until then, which the component may not have taken.
 */
export function createShownValue(
  input: Accessor<HTMLInputElement | undefined>,
  text: Accessor<string>,
  revision: Accessor<number>,
): void {
  createEffect(
    () => [input(), text(), revision()] as const,
    ([element, shown]) => showValue(element, shown),
  );
}

export function showValue(input: HTMLInputElement | undefined, text: string): void {
  if (input && input.value !== text) input.value = text;
}
