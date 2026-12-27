// What scrolls an element.

/** What `element` is in, from the inside out, through the shadow roots of custom elements. */
export function around(element: Element): Element[] {
  const above = element.parentElement ?? (element.getRootNode() as Partial<ShadowRoot>).host;
  return above ? [above, ...around(above)] : [];
}

/** The nearest element that scrolls `element` up and down; undefined when the page does. One that scrolls sideways
 * says `auto` for both, so what counts is whether it holds more than it shows. */
export const scrollerOf = (element: Element): HTMLElement | undefined =>
  around(element).find(
    (above): above is HTMLElement =>
      above !== document.body &&
      above !== document.documentElement &&
      above.scrollHeight > above.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(above).overflowY),
  );
