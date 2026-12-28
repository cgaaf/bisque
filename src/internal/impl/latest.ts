import { latest as solidLatest } from "solid-js";

/**
 * Solid's `latest`, for a value that can go away. `<Show>` and `<Match>` throw when what they give their children is
 * read once it is gone. They let a `latest` look past that, but in Solid 2.0.6 not one that runs again as part of the
 * very change that takes the value away, and an error nobody catches stops every update of the app. What reads it goes
 * when that change lands, so the `undefined` it gets here is never on screen.
 */
export function latest<T>(read: () => T): T {
  try {
    return solidLatest(read);
  } catch (error) {
    // Those two throw a text. What an app throws, or a value that is still loading, is left alone.
    if (typeof error !== "string" || !/stale/i.test(error)) throw error;
    return undefined as T;
  }
}
