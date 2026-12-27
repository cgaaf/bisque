// Generated from src: change that.

import { type Accessor } from "solid-js";
export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";
/** Where an avatar's image reports how it is loading, so its root (and the fallback) can read it. */
export type ImageSlot = {
    add: (status: Accessor<ImageLoadingStatus>) => void;
    remove: (status: Accessor<ImageLoadingStatus>) => void;
    root: Accessor<HTMLElement | undefined>;
    setRoot: (element: HTMLElement) => void;
};
/**
 * The loading status of the image inside an avatar root: "idle" while there is none. Returns it and the slot the
 * image reports to (`createImageLoadingStatus`).
 *
 * The images are kept here, in a signal TypeScript writes, not in a source of the root's: an image leaves when its
 * avatar does, and an avatar in a `for` row that a new answer from a server removes can't call an action from its
 * cleanup (`ACTION_CALLED_IN_OWNED_SCOPE`). Nor does the image pass its status on from an effect: the root reads the
 * image's own status, so a change reaches the image and the fallback in one flush.
 */
export declare function createImageSlot(): [Accessor<ImageLoadingStatus>, ImageSlot];
/**
 * Loads `src` (or `srcset`) off-screen and reports how it went, so the visible `<img>` can be mounted only once it
 * has loaded. No source at all is an error, which shows the fallback. The status is reported to `slot` while the
 * image exists.
 *
 * "loading" is derived, not written: the status is the outcome recorded for the current source, else "loading".
 * Written by the effect that starts the load, in the flush where the source changed, it would make everything that
 * reads the source and the status run twice for one change (`EFFECT_RELAY_TEAR`). Outcomes are recorded from the
 * image's events, after the flush.
 */
export declare function createImageLoadingStatus(src: Accessor<string | undefined>, srcset: Accessor<string | undefined>, crossOrigin: Accessor<string | undefined>, referrerPolicy: Accessor<string | undefined>, slot: ImageSlot | undefined, loading: Accessor<string | undefined>, fetchPriority: Accessor<string | undefined>, imageSizes: Accessor<string | undefined>): Accessor<ImageLoadingStatus>;
/**
 * True once `delay` milliseconds have passed since the first call (at once for 0). Once true it stays true, so a
 * shown fallback isn't hidden again by a later change of delay.
 */
export declare function createDelayPassed(delay: Accessor<number>): Accessor<boolean>;
