// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/** The element id a same-document fragment link points at (`"#intro"` gives `"intro"`), else undefined. */
export declare function targetId(href: string | undefined): string | undefined;
/**
 * The active id for the current scroll position: of the targets whose top has reached the line `offset` px below
 * the top of the scrollport, the lowest one (the section being read, however tall it is). At the end of a
 * scrollable range, the last target on the page, which may never reach the line. Undefined while no target has
 * reached the line yet.
 */
export declare function activeTarget(ids: string[], container: MaybeElement, offset: number): string | undefined;
/**
 * Follows which of `ids` is active in `container` (the viewport when undefined) as it scrolls, resizes and as the
 * targets come and go, with the line for "reached" `offset` px below the scrollport's top (a sticky header's
 * height). See `activeTarget` for the rule.
 *
 * `activate(id)` makes `id` active at once, for a link that was just clicked: the scroll the click starts (smooth
 * or not) doesn't override it, and neither does where it ends. A target near the end of the page can't reach the
 * line, so the position alone would name another; the clicked id stays active until the user scrolls again.
 *
 * `onChange` is called with each new active id, from an event or a frame, never during a reactive update.
 */
export declare function createScrollSpy(ids: Accessor<string[]>, container: Accessor<MaybeElement>, offset: Accessor<number>, onChange?: (id: string | undefined) => void): [Accessor<string | undefined>, (id: string) => void];
/**
 * Scroll spy over the sections that the fragment links inside `nav` point at (`<a href="#intro">`): the links are
 * the registry, re-read when they change, so a list rendered from content that arrives later needs nothing more.
 * A primary click on one of those links (or Enter on it) makes its target active at once (`createScrollSpy`'s
 * `activate`). In the viewport the browser's own navigation still happens, so the URL and `:target` update as
 * without script; in a `container`, `scrollWithin` scrolls only the container.
 */
export declare function createTableOfContents(nav: Accessor<MaybeElement>, container: Accessor<MaybeElement>, offset: Accessor<number>, onChange: (id: string | undefined) => void): Accessor<string | undefined>;
export type LinkRect = {
    top: number;
    left: number;
    width: number;
    height: number;
};
/**
 * The box of the link to `activeId` inside `nav`, relative to the nav's padding box (including its own scroll),
 * for an indicator. Measured after the change that set `activeId` (in a microtask, still before the next paint),
 * and again when the nav or its content resizes. Undefined while no link is active or none points at it.
 */
export declare function createActiveLinkRect(nav: Accessor<MaybeElement>, activeId: Accessor<string | undefined>): Accessor<LinkRect | undefined>;
export {};
