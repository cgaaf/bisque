// Generated from src: change that.

/** What `element` is in, from the inside out, through the shadow roots of custom elements. */
export declare function around(element: Element): Element[];
/** The nearest element that scrolls `element` up and down; undefined when the page does. One that scrolls sideways
 * says `auto` for both, so what counts is whether it holds more than it shows. */
export declare const scrollerOf: (element: Element) => HTMLElement | undefined;
