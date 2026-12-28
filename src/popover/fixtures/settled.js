import { onSettled } from "solid-js";

/** Focuses the element with this id once the component that calls it is in the page. */
export function onceSettled(id) {
  onSettled(() => {
    document.getElementById(id)?.focus();
  });
}
