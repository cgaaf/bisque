// When to ask a server: after a pause in typing, and when the end of a list comes near. `../loading.d.rx` declares
// how `.rx` may call it.
import { createEffect, createSignal, untrack, type Accessor } from "solid-js";
import { latest } from "./latest.ts";

/** `text`, once it hasn't changed for `delay` ms. */
export function createDebounced(text: Accessor<string>, delay: Accessor<number>): Accessor<string> {
  const [settled, setSettled] = createSignal(untrack(text));
  createEffect(
    // The latest, because a question that reads `text` too would hold it until its answer.
    () => latest(text),
    (next) => {
      const timer = setTimeout(() => setSettled(next), untrack(delay));
      return () => clearTimeout(timer);
    },
  );
  return settled;
}

/**
 * Calls `onEnter` when `element` is in view, or less than a screen of its scroller away, while `enabled`. Enabled
 * again, it looks again: a page that didn't fill the list is followed by the next one.
 */
export function createInView(
  element: Accessor<HTMLElement | undefined>,
  enabled: Accessor<boolean>,
  onEnter: () => void,
): void {
  createEffect(
    () => (enabled() ? element() : undefined),
    (el) => {
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          onEnter();
        },
        // The first is for the page's own scrolling, the second for an element that scrolls.
        { rootMargin: "0px 0px 100%", scrollMargin: "0px 0px 100%" },
      );
      observer.observe(el);
      return () => observer.disconnect();
    },
  );
}
