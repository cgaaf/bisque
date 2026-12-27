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

/** Its exit starts as it was seen on its way in, and not from the whole of it. */
const goFrom = (child: HTMLElement, seen: Record<string, string>) => {
  for (const { effect } of finite(child)) {
    if (!(effect instanceof KeyframeEffect)) continue;
    const frames = effect.getKeyframes();
    const first = effect.getTiming().direction === "reverse" ? frames.at(-1) : frames[0];
    for (const name in seen) if (first && frames.some((frame) => name in frame)) first[name] = seen[name];
    effect.setKeyframes(frames);
  }
};

/** What waits for the document to change, by container. */
const pending = new Map<HTMLElement, () => void>();
/** One in another goes first, and has its old height again by the time the other looks: what is below it goes along. */
const start = (root: HTMLElement) => {
  const move = pending.get(root);
  pending.delete(root);
  if (!move) return;
  for (const other of pending.keys()) if (root.contains(other)) start(other);
  move();
};

export function createMotion(element: Accessor<HTMLElement | undefined>, change: Accessor<unknown>): void {
  /** What is on its way out, each with what makes it as it was. */
  const leaving = new Map<Node, () => void>();
  let moving: Animation[] = [];
  let waiting: HTMLElement | undefined;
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
    for (const [child, { width, height }] of gone) {
      const were: [Element, string, string | null][] = [];
      const set = (on: Element, name: string, value?: string) => {
        were.push([on, name, on.getAttribute(name)]);
        if (value === undefined) on.removeAttribute(name);
        else on.setAttribute(name, value);
      };
      const { cssText } = child.style;
      child.removeAttribute("data-entering");
      set(child, "inert", "");
      // Its inputs no longer belong to the form, nor to a group of radios.
      for (const input of child.querySelectorAll("input, select, textarea, button")) {
        set(input, "form", "");
        set(input, "name");
      }
      Object.assign(child.style, {
        position: "absolute",
        boxSizing: "border-box",
        margin: "0",
        inset: "0 auto auto 0",
        width: `${width}px`,
        height: `${height}px`,
      });
      root.append(child);
      // To the browser it is new, so whatever enters in it by `@starting-style` or by keyframes begins again.
      for (const animation of finite(child, { subtree: true })) animation.finish();
      leaving.set(child, () => {
        leaving.delete(child);
        child.removeAttribute("data-ending-style");
        child.style.cssText = cssText;
        for (const [on, name, value] of were)
          if (value === null) on.removeAttribute(name);
          else on.setAttribute(name, value);
      });
    }
    // Where that is depends on how far the container is scrolled, and on a `translate` of its own.
    const { x, y } = root.getBoundingClientRect();
    const places = gone.map(([child]) => child.getBoundingClientRect());
    for (const [at, [child, box]] of gone.entries()) {
      child.style.left = `${box.x + x - places[at].x}px`;
      child.style.top = `${box.y + y - places[at].y}px`;
      child.setAttribute("data-ending-style", "");
      if (box.seen) goFrom(child, box.seen);
    }
  };

  const move = (root: HTMLElement, from: Look) => {
    comeBack(observer?.takeRecords() ?? []);
    const { transitionDuration, transitionTimingFunction, position, display, flexDirection } =
      getComputedStyle(root);
    stop();
    const timing = { duration: seconds(transitionDuration), easing: firstOf(transitionTimingFunction) };
    if (timing.duration === 0) return;

    if (position === "static") root.style.position = "relative";
    // A row can't leave the columns of its table, and the rows stretch to its height.
    const isTable = display.startsWith("table");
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
    /** Between its place and one so far from it, added to a `translate` of its own. */
    const glide = (child: HTMLElement, by: Place | undefined, away?: boolean) => {
      if (!by || (Math.abs(by.x) < 0.5 && Math.abs(by.y) < 0.5)) return;
      const frames = [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }];
      if (away) frames.reverse();
      return child.animate(frames, { ...timing, composite: "add", fill: away ? "forwards" : "none" });
    };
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
    if (!isTable && Math.abs(from.height - now.height) >= 0.5) {
      // The children are laid out for the new height all along: rows don't stretch, and what has no room yet isn't seen.
      const heights = {
        height: [`${from.height}px`, `${now.height}px`],
        boxSizing: ["border-box", "border-box"],
        overflowY: ["clip", "clip"],
        alignContent: ["start", "start"],
      };
      moving.push(root.animate(heights, timing));
      if (flexDirection.startsWith("column"))
        for (const child of now.boxes.keys()) moving.push(child.animate({ flexShrink: [0, 0] }, timing));
    }

    for (const child of entering) void ended(child).then(() => child.removeAttribute("data-entering"));
  };

  const values = createMemo(() => held(change()), { equals: same });
  createEffect(
    () => {
      values();
      const root = element();
      if (root?.isConnected) {
        const from = look(root);
        waiting = root;
        pending.set(root, () => move(root, from));
      }
      return root;
    },
    (root) => {
      if (root) start(root);
    },
  );
  onCleanup(() => {
    stop();
    observer?.disconnect();
    if (waiting) pending.delete(waiting);
  });
}
