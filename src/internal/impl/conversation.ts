// Where a conversation is scrolled to (src/conversation/conversation.rx). The turns are found in the document, by the
// attribute their part gives them, so it doesn't matter how the app renders them.
import { createSignal, untrack, type Accessor } from "solid-js";
import { watch } from "./watch.ts";

const TURN = "data-bisque-turn";

const goTo = (view: HTMLElement, top: number, behavior: ScrollBehavior) =>
  view.scrollTo({
    top,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior,
  });

/**
 * Follows the turns in `viewport`. It opens at its end. A turn that is added at the end later was asked for by the
 * person: it goes to the top, where its reply can grow below it without anything moving, and nothing scrolls after that.
 *
 * Returns the turn that was added last, by the id in its attribute; whether the end of what is said is in view; and what
 * goes there.
 */
export function createConversation(
  viewport: Accessor<HTMLElement | undefined>,
): [Accessor<string | undefined>, Accessor<boolean>, () => void] {
  const [current, setCurrent] = createSignal<string | undefined>(undefined);
  const [atEnd, setAtEnd] = createSignal(true);
  let known = new Set<Element>();
  /** What waits for the viewport to be shown: nothing scrolls while it is hidden. */
  let due: (() => void) | undefined;

  const shown = (view: HTMLElement, scroll: () => void) => {
    due = view.clientHeight > 0 ? undefined : scroll;
    if (!due) scroll();
  };
  /** The last thing said. Its turn may be higher than what is in it. */
  const lastWords = () => {
    const turn = [...known].at(-1);
    return turn?.lastElementChild ?? turn;
  };
  /** How far the end is below the view. */
  const below = (view: HTMLElement) => {
    const words = lastWords();
    if (!words) return 0;
    const { top } = view.getBoundingClientRect();
    return words.getBoundingClientRect().bottom - (top + view.clientTop + view.clientHeight);
  };

  watch(viewport, (view) => {
    if (!view) return;
    const read = () => void setAtEnd(below(view) <= 1);
    const sizes = new ResizeObserver(() => {
      if (due) shown(view, due);
      read();
    });
    let words: Element | undefined;
    const look = () => {
      const turns = [...view.querySelectorAll(`[${TURN}]`)];
      const last = turns.at(-1);
      const isNew = last !== undefined && !known.has(last);
      // Several turns at once, or none of those that were there: another conversation, or one that was loaded.
      const goesOn = known.size > 0 ? turns.some((turn) => known.has(turn)) : turns.length === 1 && begun;
      known = new Set(turns);
      if (isNew) setCurrent(goesOn ? last.getAttribute(TURN)! : undefined);
      else if (!turns.some((turn) => turn.getAttribute(TURN) === untrack(current))) setCurrent(undefined);
      if (isNew && !goesOn) shown(view, () => view.scrollTo({ top: view.scrollHeight, behavior: "instant" }));
      const next = lastWords();
      if (next !== words) {
        if (words) sizes.unobserve(words);
        if (next) sizes.observe(next);
        words = next;
      }
      read();
    };
    let begun = false;
    look();
    begun = true;
    sizes.observe(view);
    const changes = new MutationObserver(look);
    changes.observe(view, { childList: true, subtree: true });
    view.addEventListener("scroll", read, { passive: true });
    return () => {
      sizes.disconnect();
      changes.disconnect();
      view.removeEventListener("scroll", read);
      known = new Set();
      due = undefined;
    };
  });

  // Once the turn has the room it is given for being the current one.
  watch(current, (id) => {
    const view = untrack(viewport);
    const turn = [...known].at(-1);
    if (!id || !view || !turn) return;
    shown(view, () => {
      const top = turn.getBoundingClientRect().top - view.getBoundingClientRect().top - view.clientTop;
      goTo(view, view.scrollTop + top - parseFloat(getComputedStyle(view).paddingTop), "smooth");
    });
  });

  const toEnd = () => {
    const view = untrack(viewport);
    if (!view) return;
    const padding = parseFloat(getComputedStyle(view).paddingBottom);
    goTo(view, view.scrollTop + Math.max(0, below(view) + padding), "smooth");
  };
  return [current, atEnd, toEnd];
}
