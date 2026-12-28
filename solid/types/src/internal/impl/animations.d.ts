// Generated from src: change that.

/**
 * The animations and transitions of an element that will end. One that never does, such as a spinner's, says nothing about
 * whether what is around it has come to rest.
 */
export declare const finite: (element: Element, options?: GetAnimationsOptions) => Animation[];
/** Calls `done` once those of the element and all in it have ended or were called off: now, when there are none. */
export declare function afterAnimations(element: Element | null | undefined, done: () => void): void;
