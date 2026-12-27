// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeElement = HTMLElement | undefined;
export type SplitterOrientation = "horizontal" | "vertical";
/** What a panel declares about itself, carried on its element (`data-bisque-splitter-panel`) as JSON. */
export type SplitterPanelSpec = {
    id: string;
    /** Percent. Undefined shares what the panels with a default leave. */
    defaultSize: number | undefined;
    minSize: number;
    maxSize: number;
    collapsible: boolean;
    collapsedSize: number;
};
/** A handle (by its `data-bisque-splitter-handle` id) and the index of the panel before it, or -1. */
export type SplitterHandleSpec = {
    id: string;
    before: number;
};
/** What a root holds, read from the DOM. */
export type SplitterItems = {
    panels: SplitterPanelSpec[];
    handles: SplitterHandleSpec[];
};
/** A panel's last open size, kept so Enter can restore it after collapsing. */
export type SplitterRestore = {
    id: string;
    size: number;
};
/**
 * What moved a handle. A drag collapses a collapsible panel once it passes halfway between its minimum and
 * collapsed sizes, and expands a collapsed one once it passes halfway back; an arrow key collapses a panel that is
 * already at its minimum and expands a collapsed one to its minimum; an exact move (Home/End, Enter, a reset)
 * collapses only when asked for the collapsed size.
 */
export type SplitterTrigger = "pointer" | "keyboard" | "exact";
export declare const EPSILON = 0.000001;
/**
 * A panel's declaration as the attribute value its element carries. Sizes are clamped to 0–100, the maximum to at
 * least the minimum, and the collapsed size to at most the minimum.
 */
export declare function encodePanel(id: string, defaultSize: number | undefined, minSize: number, maxSize: number, collapsible: boolean, collapsedSize: number): string;
/** Reads a panel's declaration back from its attribute value; undefined when it isn't one. */
export declare function decodePanel(text: string | null): SplitterPanelSpec | undefined;
/** Whether a panel at `size` is collapsed: it is collapsible and no bigger than its collapsed size. */
export declare function isCollapsed(size: number | undefined, panel: SplitterPanelSpec | undefined): boolean;
/**
 * Makes any list of numbers a valid layout for `panels`: one size per panel, scaled to sum to 100, each within its
 * panel's bounds (or exactly collapsed), the difference handed to the panels that can still take it, in order.
 * When the bounds can't all be met (minimums that add up to more than 100), the sum wins over the bounds.
 */
export declare function validateLayout(layout: readonly number[], panels: readonly SplitterPanelSpec[]): number[];
/**
 * The layout before anything has moved: `defaultSizes` when it has one size per panel, else each panel's
 * `defaultSize`, with what those leave shared equally by the panels without one.
 */
export declare function initialLayout(panels: readonly SplitterPanelSpec[], defaultSizes?: readonly number[]): number[];
/**
 * The layout to show for the panels a root holds now, from sizes that were given for some set of panels:
 * - `ids` names the panels `sizes` belonged to (the root's own layout): each panel still there keeps its size, a
 *   new one takes its default (or an equal share), and the result is validated. That is what keeps sizes sane when
 *   a panel is added or removed after mount.
 * - Without `ids` (the app's `sizes`, `defaultSizes`), sizes are positional: used when there is one per panel,
 *   otherwise the panels' defaults apply.
 */
export declare function resolveLayout(sizes: readonly number[] | undefined, ids: readonly string[], panels: readonly SplitterPanelSpec[]): number[];
/**
 * Moves the handle between panel `handle` and panel `handle + 1` by `delta` percent (positive grows the panel
 * before it). The shrinking side gives the space, starting with the adjacent panel and moving outwards as panels
 * reach their minimum; the growing side takes it, the adjacent panel first, spilling outwards as panels reach
 * their maximum. Collapsed panels other than the adjacent one are passed over on both sides. Returns the layout
 * unchanged when the move isn't possible, and moves as far as the bounds allow otherwise.
 */
export declare function moveHandle(layout: readonly number[], panels: readonly SplitterPanelSpec[], handle: number, delta: number, trigger: SplitterTrigger): number[];
/** Whether two layouts are the same, size for size. */
export declare function sameSizes(a: readonly number[], b: readonly number[]): boolean;
/**
 * The smallest and largest sizes the panel before `handle` can reach by moving that handle alone, given every
 * other panel's bounds: what the handle reports as `aria-valuemin` and `aria-valuemax`, and where Home and End take
 * it. A collapsible panel's smallest is its collapsed size, when the panels after the handle can take the space.
 */
export declare function handleRange(layout: readonly number[], panels: readonly SplitterPanelSpec[], handle: number): [number, number];
/** One end of `handleRange`, as a whole percent: what the handle announces (`aria-valuemin`, `aria-valuemax`). */
export declare function handleLimit(layout: readonly number[], panels: readonly SplitterPanelSpec[], handle: number, end: "min" | "max"): number;
/**
 * The layout a key press on the handle after panel `handle` asks for, or null for a key the handle doesn't take.
 * Per the APG Window Splitter pattern: the arrows along the group's axis move the handle by `step` (Left/Right in a
 * horizontal group, mirrored in a right-to-left one; Up/Down in a vertical group). Home gives the panel before it
 * its smallest allowed size and End its largest, exactly the ends of `handleRange` that the handle announces: for a
 * collapsible panel Home collapses it (the APG's "may completely collapse"). Enter is `toggleCollapse`.
 */
export declare function keyLayout(key: string, layout: readonly number[], panels: readonly SplitterPanelSpec[], handle: number, step: number, orientation: SplitterOrientation, rtl: boolean): number[] | null;
/**
 * Which panel Enter on the handle after panel `handle` collapses or expands: the panel before it when that one is
 * collapsible (the APG's primary pane), else the panel after it when that one is (a sidebar on the far side), else
 * -1.
 */
export declare function collapseTarget(panels: readonly SplitterPanelSpec[], handle: number): number;
/**
 * Collapses panel `index` if it is open, or expands it if it is collapsed, through the handle beside it. A panel
 * expands to `restore` (its size before it collapsed), at least its minimum size; without one, to its default size
 * or minimum.
 */
export declare function toggleCollapse(layout: readonly number[], panels: readonly SplitterPanelSpec[], index: number, restore: number | undefined): number[];
/** Resizes panel `index` to `size` through the handle after it, or the one before it for the last panel. */
export declare function resizePanel(layout: readonly number[], panels: readonly SplitterPanelSpec[], index: number, size: number): number[];
/** The size Enter restores panel `id` to, if one was remembered. */
export declare function restoreSizeFor(list: readonly SplitterRestore[], id: string): number | undefined;
/**
 * `list` with the size each panel had in `before` remembered for every panel that is collapsed in `after` and was
 * open in `before`: what Enter restores it to.
 */
export declare function rememberCollapsed(list: readonly SplitterRestore[], panels: readonly SplitterPanelSpec[], before: readonly number[], after: readonly number[]): SplitterRestore[];
/** The ids of `panels`, in order. */
export declare function panelIds(panels: readonly SplitterPanelSpec[]): string[];
/** The index of panel `id` in `panels`, or -1. */
export declare function panelIndex(panels: readonly SplitterPanelSpec[], id: string): number;
/** The index of the panel before handle `id`, or -1 for a handle that isn't between two panels. */
export declare function handleBefore(items: SplitterItems, id: string): number;
/** A size as the handle announces it: a whole percent. */
export declare function roundSize(size: number | undefined): number | undefined;
/** A panel's flex grow factor: its size, or before the root has read the panels, its default size or 1. */
export declare function panelGrow(size: number | undefined, fallback: number | undefined): string;
/** Whether `element` lays out right to left. */
export declare function isRightToLeft(element: Element | null | undefined): boolean;
/**
 * The panels (with what each declares) and handles inside `root` that belong to it, not to a splitter nested in one
 * of its panels, in document order. Panels and handles don't register: they carry `data-bisque-splitter-panel` and
 * `data-bisque-splitter-handle`, and the root reads them, first in a microtask after it mounts, then whenever its
 * children or those attributes change (a MutationObserver), and outside the flush, so readers see each change once
 * (as `createLabels` does). The value changes only when what was read differs.
 */
export declare function createSplitterRegistry(root: Accessor<MaybeElement>): Accessor<SplitterItems>;
/** What the drag reads from the root, live. */
export type SplitterDragOptions = {
    layout: number[];
    items: SplitterItems;
    orientation: SplitterOrientation;
    disabled: boolean;
};
/**
 * Dragging a handle of `root` with a pointer. A primary-button press on one of its handles (not a nested
 * splitter's, not a disabled one) focuses the handle, captures the pointer on it and starts the drag; moving the
 * pointer moves the handle by the distance from the press, converted to percent of the space the root's panels
 * share (the root less its handles), and mirrored in a right-to-left horizontal group. Each layout is computed
 * from the one at the press, so dragging past a panel's minimum and back restores it. `onChange` gets each new
 * layout, `onCommit` the last one on release if anything changed, and `onDragging` the handle's id at the press and
 * "" at the release.
 */
export declare function createSplitterDrag(root: Accessor<MaybeElement>, options: Accessor<SplitterDragOptions>, onChange: (sizes: number[]) => void, onCommit: (sizes: number[]) => void, onDragging: (handle: string) => void): void;
export {};
