// The steps of a stepper, read from the page. `../stepper.d.rx` declares how `.rx` may call it.
import { createEffect, createSignal, type Accessor } from "solid-js";

/** `state` is how the app marked the step: `disabled`, `completed` or neither. */
export type StepEntry = { value: string; state: string };

/** A step's element carries its value in `data-value` and its state in this attribute. */
const STEP = "data-bisque-step";

/**
 * The steps in `list`, in the order they have there. They are read from the elements, outside the flush that changes
 * them: a step that registered from an effect would make its readers run twice (`EFFECT_RELAY_TEAR`), and one
 * removed with its `for` row couldn't unregister with an action. Steps of a stepper nested in a step are left out.
 */
export function createSteps(list: Accessor<HTMLElement | undefined>): Accessor<StepEntry[]> {
  const [steps, setSteps] = createSignal<StepEntry[]>([], {
    equals: (a, b) =>
      a.length === b.length &&
      a.every((step, index) => step.value === b[index].value && step.state === b[index].state),
  });
  createEffect(
    () => list(),
    (el) => {
      if (!el) return;
      let live = true;
      const read = () => {
        if (!live) return;
        const own = [...el.querySelectorAll(`[${STEP}]`)].filter((item) => item.closest("ol") === el);
        setSteps(
          own.map((item) => ({ value: item.getAttribute("data-value")!, state: item.getAttribute(STEP)! })),
        );
      };
      queueMicrotask(read);
      const observer = new MutationObserver(read);
      observer.observe(el, { childList: true, subtree: true, attributeFilter: ["data-value", STEP] });
      return () => {
        live = false;
        observer.disconnect();
      };
    },
  );
  return steps;
}
