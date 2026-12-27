/** Focuses the first trigger, as an app's action may. */
export const focusFirst = (event) =>
  event.currentTarget.closest("main").querySelector("[data-tooltip-value]").focus();
