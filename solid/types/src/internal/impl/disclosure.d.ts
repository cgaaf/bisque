// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
/**
 * Keeps a `<details>` in step with `open`, reports when the browser opened or closed it, and writes the panel's
 * measured size to `--<prefix>-height` and `--<prefix>-width` on the panel.
 *
 * - The trigger part cancels the summary's own toggle and asks the component instead, so a controlled `open`
 *   decides. What the browser does by itself (find-in-page opening it, another `<details>` of the same `name`
 *   closing it) can't be vetoed: it is reported through `onOpenChange`, and if the owner disagrees the element is
 *   put back.
 * - Opening sets `open` at once. The size variables already hold the panel's height in px (a closed panel is
 *   still laid out), so a stylesheet can transition `height` from 0 to `var(--…-height)`; once the open animation
 *   has finished they become `auto`, so the content can resize.
 * - Closing is sequenced, because a `<details>` hides its content the moment it closes. Chrome can keep it
 *   visible for a transition (`content-visibility` with `allow-discrete` on `::details-content`); Firefox can't,
 *   and in WebKit a height transition under it didn't run. The variables go back to px, the panel gets
 *   `data-ending-style`, and the element closes when the panel's animations end.
 *   A close the browser makes by itself (a sibling of the same `name` opened) happens at once.
 */
export declare function createDisclosure(element: Accessor<HTMLDetailsElement | undefined>, panel: Accessor<MaybeElement>, open: Accessor<boolean>, prefix: string, onOpenChange: (open: boolean) => void): void;
export type Orientation = "horizontal" | "vertical";
/**
 * Moves focus between the triggers of the accordion that owns `event.currentTarget`: the arrow keys of
 * `orientation`, Home and End. Triggers carry `data-bisque-accordion-trigger` (and `data-disabled` when they can't
 * take focus); the root carries `data-bisque-accordion`. Triggers of an accordion nested in a panel are skipped.
 * Keys pressed anywhere else (an input in a panel) are left alone, since only a trigger calls this.
 */
export declare function focusAdjacentTrigger(event: KeyboardEvent, orientation: Orientation, loop: boolean): void;
export {};
