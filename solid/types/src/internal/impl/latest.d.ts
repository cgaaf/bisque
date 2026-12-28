// Generated from src: change that.

/**
 * Solid's `latest`, for a value that can go away. `<Show>` and `<Match>` throw when what they give their children is
 * read once it is gone. They let a `latest` look past that, but in Solid 2.0.6 not one that runs again as part of the
 * very change that takes the value away, and an error nobody catches stops every update of the app. What reads it goes
 * when that change lands, so the `undefined` it gets here is never on screen.
 */
export declare function latest<T>(read: () => T): T;
