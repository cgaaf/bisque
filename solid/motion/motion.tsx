// Generated from src/motion/motion.rx: change that.

// Movement for what an app adds, removes and rearranges: the questions of a survey, the rows of a list, the steps of a
// form. The platform animates a change of style. It doesn't animate a new place, which comes from layout, nor the exit of
// an element that is gone. View Transitions do both and ship everywhere, and aren't used: a document has one at a time,
// so a second change makes the first one jump to its end, and a press during one lands on its pictures and not on the page.
//
// Say in `change` what the children depend on. When it is a new value, each child glides from where it was to where it
// is, the container's height with it. `transition: height 200ms ease` on the container is how long and how, and none is
// no movement. A child that is new has `data-entering` while its own animation runs, and one that is gone is kept with
// `data-ending-style` while its animation does: style both with `@keyframes`. A row of a table has no exit.
import { action, createMemo, createSignal, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergePropsExcept, createRef } from "../../src/internal/impl/props.ts";
import { createMotion } from "../../src/internal/impl/motion.ts";
import { type DivProps, type PartProps } from "../types.tsx";

// Spread on the element that holds the children, where that is a part of its own, such as a SortableRoot or a card.
export function motionRoot(change: Accessor<unknown>): Accessor<PartProps> {
  const write = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(write);
  createMotion(element, change);
  return createMemo<PartProps>(() => ({ ref: setElement }));
}

export type MotionRootProps = {
  // What the children depend on: a value, or a list of several. They move when it changes, and at no other time.
  change: unknown;
} & DivProps;

export function MotionRoot(props: MotionRootProps) {
  const own = motionRoot(createMemo(() => props.change));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["change"])));
  return <div {...merged()}>{props.children}</div>;
}
