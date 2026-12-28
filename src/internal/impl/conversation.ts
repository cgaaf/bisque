// Where a conversation is scrolled to (src/conversation/conversation.rx). The turns are found in the document, by the
// attribute their part gives them, so it doesn't matter how the app renders them.
import { createSignal, flush, untrack, type Accessor } from "solid-js";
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
  let known: Element[] = [];
  /** What waits for the viewport to be shown: nothing scrolls while it is hidden. */
  let due: (() => void) | undefined;

  const shown = (view: HTMLElement, scroll: () => void) => {
    due = view.clientHeight > 0 ? undefined : scroll;
    if (!due) scroll();
  };
  const isCurrent = (turn: Element | undefined) => turn?.getAttribute(TURN) === untrack(current);
  /** How far the end is below the view: of what is in the last turn, which may be higher than that. */
  const below = (view: HTMLElement) => {
    const last = known.at(-1);
    if (!last) return 0;
    const parts = [...last.children].filter((part) => part.getClientRects().length > 0);
    const end = Math.max(
      ...(parts.length > 0 ? parts : [last]).map((part) => part.getBoundingClientRect().bottom),
    );
    return end - (view.getBoundingClientRect().top + view.clientTop + view.clientHeight);
  };

  /** To the last turn, which goes to the top. */
  const toTurn = (view: HTMLElement) => {
    const top = known.at(-1)!.getBoundingClientRect().top - view.getBoundingClientRect().top - view.clientTop;
    goTo(view, view.scrollTop + top - parseFloat(getComputedStyle(view).paddingTop), "smooth");
  };

  watch(viewport, (view) => {
    if (!view) return;
    const read = () => void setAtEnd(below(view) <= 1);
    const sizes = new ResizeObserver(() => {
      if (due) shown(view, due);
      read();
    });
    let watched: Element[] = [];
    let begun = false;
    const look = () => {
      const before = known;
      known = [...view.querySelectorAll(`[${TURN}]`)];
      const last = known.at(-1);
      if (last && !before.includes(last)) {
        const id = last.getAttribute(TURN)!;
        // The turn that was asked last was made again, as when its key changes from the app's to the server's.
        const again =
          known.length === before.length &&
          isCurrent(before.at(-1)) &&
          before.slice(0, -1).every((turn, at) => turn === known[at]);
        // Several turns at once, or none of those that were there: another conversation, or one that was loaded.
        const goesOn =
          before.length > 0 ? before.some((turn) => known.includes(turn)) : known.length === 1 && begun;
        if (again || goesOn) {
          setCurrent(id);
          // It has the room it is given for being the current one, and its attribute, before anything is measured: the
          // view isn't too short for a moment, and the styles it starts from (`@starting-style`) are those of its first.
          flush();
        } else {
          setCurrent(undefined);
        }
        // The reader of a turn that was made again stays where they are.
        if (!again) shown(view, goesOn ? () => toTurn(view) : () => goTo(view, view.scrollHeight, "instant"));
      } else {
        if (!known.some(isCurrent)) setCurrent(undefined);
        // Older turns came in above. The browser holds what is read in place, but not at the very top.
        const first = known.find((turn) => before.includes(turn));
        if (first && first !== known[0] && view.scrollTop === 0) {
          const moved = first.getBoundingClientRect().top - known[0].getBoundingClientRect().top;
          goTo(view, moved, "instant");
        }
      }
      // Any part of the last turn may grow, and the turn itself hides that while it is higher than what is in it.
      const parts = last ? [last, ...last.children] : [];
      for (const part of watched) if (!parts.includes(part)) sizes.unobserve(part);
      for (const part of parts) if (!watched.includes(part)) sizes.observe(part);
      watched = parts;
      read();
    };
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
      known = [];
      due = undefined;
    };
  });

  const toEnd = () => {
    const view = untrack(viewport);
    if (!view) return;
    const padding = parseFloat(getComputedStyle(view).paddingBottom);
    goTo(view, view.scrollTop + Math.max(0, below(view) + padding), "smooth");
  };
  return [current, atEnd, toEnd];
}
