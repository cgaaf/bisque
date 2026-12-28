/** Focuses the first trigger, as an app's action may. */
export const focusFirst = (event) =>
  event.currentTarget.closest("main").querySelector("[data-tooltip-value]").focus();

/** Focuses the trigger of that name, as an effect of the app may. */
export const focusNamed = (name) => document.querySelector(`[data-tooltip-value="${name}"]`).focus();
