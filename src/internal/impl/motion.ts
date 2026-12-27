// What changes places in a container, what enters it and what leaves it (src/motion/motion.rx).
//
// Where everything is gets noted in the computation that the change reaches before the document does, and again once the
// document has changed. A child that is somewhere else then glides there from where it was seen last, by `translate`, which
// needs no layout; the container goes to its new height with them. What was taken out is put back, out of the flow and
// inert, until its exit animation has ended.
import { createEffect, createMemo, onCleanup, type Accessor } from "solid-js";

const seconds = (text: string) => Number.parseFloat(text) * (text.endsWith("ms") ? 1 : 1000) || 0;
/** The first of a list such as `ease, cubic-bezier(0, 0, 1, 1)`. */
const firstOf = (list: string) => /^(?:[^,(]|\([^)]*\))+/.exec(list)?.[0] ?? "ease";
const finite = (element: Element, options?: GetAnimationsOptions) =>
  element.getAnimations(options).filter((each) => each.effect?.getComputedTiming().endTime !== Infinity);
/** Its own animations have ended, or were called off. One that never ends isn't waited for. */
const ended = (element: Element) =>
  Promise.allSettled(finite(element).map((animation) => animation.finished));

/** All that a list and the lists in it hold: one in a store stays the same list, and one that is computed is always new. */
const held = (value: unknown): unknown[] =>
  Array.isArray(value) ? [value.length, ...value.flatMap(held)] : [value];
const same = (a: unknown[], b: unknown[]) =>
  a.length === b.length && a.every((each, at) => Object.is(each, b[at]));

type Box = { x: number; y: number; width: number; height: number; seen?: Record<string, string> };
type Place = { x: number; y: number };
type Look = { height: number; boxes: Map<HTMLElement, Box> };

const apart = (from: Place | undefined, to: Place): Place | undefined =>
  from && { x: from.x - to.x, y: from.y - to.y };

/**
 * How far a child that only one of two looks has is from the place between its neighbors in the other. It opens there and
 * closes there, so several at once don't lie over what makes room for them.
 */
const gap = (child: HTMLElement, here: Look, there: Look): Place | undefined => {
  const all = [...here.boxes.keys()];
  const at = all.indexOf(child);
  const next = all.slice(at).find((each) => there.boxes.has(each));
  if (next) return apart(there.boxes.get(next), here.boxes.get(child)!);
  const previous = all.slice(0, at).findLast((each) => there.boxes.has(each));
  return previous && apart(there.boxes.get(previous), here.boxes.get(previous)!);
};

/** As high as it is, whatever room there is. */
const HELD = {
  flexGrow: [0, 0],
  flexShrink: [0, 0],
  flexBasis: ["auto", "auto"],
  boxSizing: ["border-box", "border-box"],
};
/** Out of the flow, and not on its way there by a transition of its own. */
const PLACED = {
  position: "absolute",
  "box-sizing": "border-box",
  "transition-property": "none",
  "margin-top": "0px",
  "margin-right": "0px",
  "margin-bottom": "0px",
  "margin-left": "0px",
  top: "0px",
  right: "auto",
  bottom: "auto",
  left: "0px",
};

/** Its exit starts as it was seen on its way in, and not from the whole of it. */
const goFrom = (child: HTMLElement, seen: Record<string, string>) => {
  for (const { effect } of finite(child)) {
    if (!(effect instanceof KeyframeEffect)) continue;
    const frames = effect.getKeyframes();
    const first = effect.getTiming().direction === "reverse" ? frames.at(-1) : frames[0];
    for (const name in seen)
      if (first && seen[name] !== "none" && frames.some((frame) => name in frame)) first[name] = seen[name];
    effect.setKeyframes(frames);
  }
};

/** What one container does: `settle` reads the new layout, and what it returns starts the movement. */
type Moves = { stop: () => void; settle: () => () => void };
const changed = new Map<HTMLElement, Moves>();
/**
 * Once the app has changed the document, and before that is painted. How high each will be is read while none is moving.
 * Then one in another starts first: it has its old height again by the time the other looks, and what is below it goes
 * along.
 */
const start = () => {
  const inFirst = [...changed]
    .toSorted(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1))
    .map(([, moves]) => moves);
  changed.clear();
  for (const { stop } of inFirst) stop();
  for (const go of inFirst.map(({ settle }) => settle())) go();
};

export function createMotion(element: Accessor<HTMLElement | undefined>, change: Accessor<unknown>): void {
  /** What is on its way out, each with what makes it as it was. */
  const leaving = new Map<Node, () => void>();
  let moving: Animation[] = [];
  let before: Look | undefined;
  let observer: MutationObserver | undefined;

  const look = (root: HTMLElement): Look => {
    const { x, y, height } = root.getBoundingClientRect();
    const boxes: Look["boxes"] = new Map();
    for (const child of root.children as HTMLCollectionOf<HTMLElement>) {
      const box = child.getBoundingClientRect();
      // One that is hidden has no place yet.
      if (leaving.has(child) || (box.width === 0 && box.height === 0)) continue;
      const style = child.hasAttribute("data-entering") && getComputedStyle(child);
      const seen = style ? { opacity: style.opacity, clipPath: style.clipPath } : undefined;
      boxes.set(child, { x: box.x - x, y: box.y - y, width: box.width, height: box.height, seen });
    }
    return { height, boxes };
  };

  const stop = () => {
    for (const animation of moving) animation.cancel();
    moving = [];
  };

  /** An app can put the same element back while it is on its way out. */
  const comeBack = (records: MutationRecord[]) => {
    for (const { addedNodes } of records) for (const node of addedNodes) leaving.get(node)?.();
  };

  /** Puts back what was taken out, where it was, for as long as its exit takes. */
  const leave = (root: HTMLElement, gone: [HTMLElement, Box][]) => {
    const placing = gone.map(([child, { width, height }]) => {
      // Each undoes one thing, unless the app has changed that meanwhile.
      const undo: (() => void)[] = [];
      const set = (on: Element, name: string, value?: string) => {
        const was = on.getAttribute(name) ?? undefined;
        const put = (next?: string) =>
          next === undefined ? on.removeAttribute(name) : on.setAttribute(name, next);
        put(value);
        undo.push(() => {
          if ((on.getAttribute(name) ?? undefined) === value) put(was);
        });
      };
      const { style } = child;
      const place = (name: string, value: string) => {
        const was = style.getPropertyValue(name);
        style.setProperty(name, value);
        const now = style.getPropertyValue(name);
        undo.push(() => {
          if (style.getPropertyValue(name) === now) style.setProperty(name, was);
        });
      };
      child.removeAttribute("data-entering");
      set(child, "inert", "");
      // Its inputs no longer belong to the form, nor to a group of radios.
      for (const input of child.querySelectorAll("input, select, textarea, button")) {
        set(input, "form", "");
        set(input, "name");
      }
      for (const [name, value] of Object.entries(PLACED)) place(name, value);
      place("width", `${width}px`);
      place("height", `${height}px`);
      root.append(child);
      // To the browser it is new, so whatever enters in it by `@starting-style` or by keyframes begins again.
      for (const animation of finite(child, { subtree: true })) animation.finish();
      leaving.set(child, () => {
        leaving.delete(child);
        child.removeAttribute("data-ending-style");
        for (const each of undo.toReversed()) each();
      });
      return place;
    });
    // Where that is depends on how far the container is scrolled, and on a `translate` of its own.
    const { x, y } = root.getBoundingClientRect();
    const places = gone.map(([child]) => child.getBoundingClientRect());
    for (const [at, [child, box]] of gone.entries()) {
      placing[at]("left", `${box.x + x - places[at].x}px`);
      placing[at]("top", `${box.y + y - places[at].y}px`);
      child.setAttribute("data-ending-style", "");
      if (box.seen) goFrom(child, box.seen);
    }
  };

  const settle = (root: HTMLElement, from: Look) => {
    comeBack(observer?.takeRecords() ?? []);
    const { transitionDuration, transitionTimingFunction, position, display, flexDirection } =
      getComputedStyle(root);
    const timing = { duration: seconds(transitionDuration), easing: firstOf(transitionTimingFunction) };
    if (timing.duration === 0) return () => {};

    // A row can't leave the columns of its table, and the rows stretch to its height.
    const isTable = display.startsWith("table");
    const { height } = root.getBoundingClientRect();
    const grows = !isTable && Math.abs(from.height - height) >= 0.5;
    if (grows && flexDirection.startsWith("column")) {
      const children = [...root.children];
      const heights = children.map((child) => `${child.getBoundingClientRect().height}px`);
      for (const [at, child] of children.entries())
        moving.push(child.animate({ ...HELD, height: [heights[at], heights[at]] }, timing));
    }

    /** Between its place and one so far from it, added to a `translate` of its own. */
    const glide = (child: HTMLElement, by: Place | undefined, away?: boolean) => {
      if (!by || (Math.abs(by.x) < 0.5 && Math.abs(by.y) < 0.5)) return;
      const frames = [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }];
      if (away) frames.reverse();
      return child.animate(frames, { ...timing, composite: "add", fill: away ? "forwards" : "none" });
    };

    return () => {
      if (position === "static") root.style.position = "relative";
      const gone = isTable ? [] : [...from.boxes].filter(([child]) => !child.isConnected);
      if (gone.length > 0) {
        leave(root, gone);
        observer ??= new MutationObserver(comeBack);
        observer.observe(root, { childList: true });
        observer.takeRecords();
      }

      const now = look(root);
      const entering = [...now.boxes.keys()].filter((child) => !from.boxes.has(child));
      for (const child of entering) child.setAttribute("data-entering", "");
      for (const [child, box] of now.boxes) {
        const animation = glide(child, apart(from.boxes.get(child), box) ?? gap(child, now, from));
        if (animation) moving.push(animation);
      }
      for (const [child] of gone) {
        const animation = glide(child, gap(child, from, now), true);
        const restore = leaving.get(child)!;
        const back = () => {
          restore();
          animation?.cancel();
        };
        leaving.set(child, back);
        void ended(child).then(() => {
          if (leaving.get(child) !== back) return;
          child.remove();
          back();
        });
      }
      if (grows) {
        // The children are laid out for the new height all along: rows don't stretch, and what has no room yet isn't seen.
        const heights = {
          height: [`${from.height}px`, `${height}px`],
          boxSizing: ["border-box", "border-box"],
          overflowY: ["clip", "clip"],
          alignContent: ["start", "start"],
        };
        moving.push(root.animate(heights, timing));
      }

      for (const child of entering) void ended(child).then(() => child.removeAttribute("data-entering"));
    };
  };

  const values = createMemo(() => held(change()), { equals: same });
  createEffect(
    () => {
      values();
      const root = element();
      // A second change before the first has started goes from what was seen as well.
      if (root?.isConnected && !changed.has(root)) before = look(root);
      return root;
    },
    (root) => {
      const from = before;
      if (!root || !from) return;
      if (changed.size === 0) queueMicrotask(start);
      changed.set(root, { stop, settle: () => settle(root, from) });
    },
  );
  onCleanup(() => {
    stop();
    observer?.disconnect();
  });
}
