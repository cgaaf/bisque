/**
 * The animations and transitions of an element that will end. One that never does, such as a spinner's, says nothing about
 * whether what is around it has come to rest.
 */
export const finite = (element: Element, options?: GetAnimationsOptions) =>
  // jsdom, where an app may run its tests, has no animations.
  (element.getAnimations?.(options) ?? []).filter(
    (each) => each.effect?.getComputedTiming().endTime !== Infinity,
  );

/** Calls `done` once those of the element and all in it have ended or were called off: now, when there are none. */
export function afterAnimations(element: Element | null | undefined, done: () => void): void {
  const running = element ? finite(element, { subtree: true }) : [];
  if (running.length === 0) done();
  else void Promise.allSettled(running.map((animation) => animation.finished)).then(done);
}
