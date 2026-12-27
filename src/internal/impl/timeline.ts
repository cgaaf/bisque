// The articles of a feed (https://www.w3.org/WAI/ARIA/apg/patterns/feed/). `../timeline.d.rx` declares how `.rx` may
// call it.
import { createEffect, type Accessor } from "solid-js";

/**
 * Numbers the articles in `container` (undefined while it isn't a feed), and moves focus between them with Page
 * Down and Page Up, from anywhere inside one. The page is the registry, so articles can be added anywhere.
 */
export function createFeed(container: Accessor<HTMLElement | undefined>): void {
  createEffect(
    () => container(),
    (el) => {
      if (!el) return;
      // Not the articles of a feed inside an article, such as an event's comments.
      const articles = () =>
        [...el.querySelectorAll<HTMLElement>("[data-bisque-article]")].filter(
          (article) => article.closest("[role=feed]") === el,
        );
      const number = () => {
        const all = articles();
        for (const [index, article] of all.entries()) {
          article.setAttribute("aria-posinset", String(index + 1));
          article.setAttribute("aria-setsize", String(all.length));
        }
      };
      const onKeyDown = (event: KeyboardEvent) => {
        const step = event.key === "PageDown" ? 1 : event.key === "PageUp" ? -1 : 0;
        if (step === 0 || event.defaultPrevented) return;
        const all = articles();
        const index = all.findIndex((article) => article.contains(event.target as Node));
        // At an end the key scrolls the page, as it does outside the feed.
        const next = index === -1 ? undefined : all[index + step];
        if (!next) return;
        event.preventDefault();
        next.focus();
      };
      number();
      const observer = new MutationObserver(number);
      observer.observe(el, { childList: true, subtree: true });
      el.addEventListener("keydown", onKeyDown);
      return () => {
        observer.disconnect();
        el.removeEventListener("keydown", onKeyDown);
      };
    },
  );
}
