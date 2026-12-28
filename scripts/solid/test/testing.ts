// What a converted fixture needs that a component does not.
export { latest, watch } from "../../../solid/watch.ts";
const isNode = (v: unknown) =>
  typeof v === "function" || (typeof v === "object" && v !== null && "nodeType" in v);
const isView = (v: unknown): boolean =>
  isNode(v) ||
  (Array.isArray(v) &&
    (v.length === 0 ||
      (v.every((x) => x == null || typeof x === "string" || isView(x)) &&
        v.some((x) => x != null && typeof x !== "string"))));
/** ReactiveScript shows any value as text, `false` and `undefined` too, and fixtures print their state that way. */
export const showText = (v: any): any =>
  isView(v) || typeof v === "string" ? v : v === undefined ? "undefined" : JSON.stringify(v);
/** A value inside a string: text as it is, and anything else as JSON. */
export const asText = (v: unknown): string =>
  typeof v === "string" ? v : v === undefined ? "undefined" : JSON.stringify(v);
