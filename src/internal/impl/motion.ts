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
/** Its own animations have ended, or were called off. */
const ended = (element: Element) =>
  Promise.allSettled(element.getAnimations().map((animation) => animation.finished));

/** All that a list and the lists in it hold: one in a store stays the same list, and one that is computed is always new. */
const held = (value: unknown): unknown[] =>
  Array.isArray(value) ? [value.length, ...value.flatMap(held)] : [value];
const same = (a: unknown[], b: unknown[]) =>
  a.length === b.length && a.every((each, at) => Object.is(each, b[at]));

type Box = { x: number; y: number; width: number; height: number };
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

export function createMotion(element: Accessor<HTMLElement | undefined>, change: Accessor<unknown>): void {
  let before: Look | undefined;
  const leaving = new Set<HTMLElement>();
  let moving: Animation[] = [];

  const look = (root: HTMLElement): Look => {
    const { x, y, height } = root.getBoundingClientRect();
    const boxes: Look["boxes"] = new Map();
    for (const child of root.children as HTMLCollectionOf<HTMLElement>) {
      if (leaving.has(child)) continue;
      const box = child.getBoundingClientRect();
      boxes.set(child, { x: box.x - x, y: box.y - y, width: box.width, height: box.height });
    }
    return { height, boxes };
  };

  const stop = () => {
    for (const animation of moving) animation.cancel();
    moving = [];
  };

  /** Puts back what was taken out, where it was, for as long as its exit takes. */
  const leave = (root: HTMLElement, child: HTMLElement, box: Box) => {
    leaving.add(child);
    child.inert = true;
    // Its inputs no longer belong to the form, nor to a group of radios.
    for (const input of child.querySelectorAll("input, select, textarea, button"))
      input.setAttribute("form", "");
    Object.assign(child.style, {
      position: "absolute",
      boxSizing: "border-box",
      margin: "0",
      top: `${box.y - root.clientTop}px`,
      left: `${box.x - root.clientLeft}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
    root.append(child);
    // To the browser it is new, so whatever enters in it by `@starting-style` or by keyframes begins again.
    for (const animation of child.getAnimations({ subtree: true }))
      if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
    child.setAttribute("data-ending-style", "");
  };

  const move = (root: HTMLElement, from: Look) => {
    const { transitionDuration, transitionTimingFunction, position } = getComputedStyle(root);
    stop();
    const timing = { duration: seconds(transitionDuration), easing: firstOf(transitionTimingFunction) };
    if (timing.duration === 0) return;

    if (position === "static") root.style.position = "relative";
    const entering = ([...root.children] as HTMLElement[]).filter(
      (child) => !from.boxes.has(child) && !leaving.has(child),
    );
    for (const child of entering) child.setAttribute("data-entering", "");
    const left: HTMLElement[] = [];
    for (const [child, box] of from.boxes) {
      if (child.isConnected) continue;
      leave(root, child, box);
      left.push(child);
    }

    const now = look(root);
    /** Between its place and one so far from it, added to a `translate` of its own. */
    const glide = (child: HTMLElement, by: Place | undefined, away?: boolean) => {
      if (!by || (Math.abs(by.x) < 0.5 && Math.abs(by.y) < 0.5)) return;
      const frames = [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }];
      if (away) frames.reverse();
      const animation = child.animate(frames, {
        ...timing,
        composite: "add",
        fill: away ? "forwards" : "none",
      });
      if (!away) moving.push(animation);
    };
    for (const [child, box] of now.boxes)
      glide(child, apart(from.boxes.get(child), box) ?? gap(child, now, from));
    for (const child of left) glide(child, gap(child, from, now), true);
    if (Math.abs(from.height - now.height) >= 0.5) {
      // The children are laid out for the new height all along: rows don't stretch, and what has no room yet isn't seen.
      const still = { boxSizing: "border-box", overflowY: "clip", alignContent: "start" };
      moving.push(
        root.animate(
          [
            { ...still, height: `${from.height}px` },
            { ...still, height: `${now.height}px` },
          ],
          timing,
        ),
      );
    }

    for (const child of entering) void ended(child).then(() => child.removeAttribute("data-entering"));
    for (const child of left)
      void ended(child).then(() => {
        leaving.delete(child);
        child.remove();
      });
  };

  const values = createMemo(() => held(change()), { equals: same });
  createEffect(
    () => {
      values();
      const root = element();
      if (root?.isConnected) before = look(root);
      return root;
    },
    (root) => {
      const from = before;
      before = undefined;
      if (root && from) move(root, from);
    },
  );
  onCleanup(stop);
}
