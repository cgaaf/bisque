// Generated from src/splitter/splitter.rx: change that.

// Splitter: panels separated by handles that resize them. Base UI has no such component; the behaviour follows
// the WAI-ARIA Authoring Practices Window Splitter pattern (https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/):
// each handle is a focusable `separator` whose value is the size of the panel before it (the primary pane), moved
// by the arrow keys along the group's axis, Home/End to the smallest/largest size that panel can reach (exactly
// what `aria-valuemin`/`aria-valuemax` announce: for a collapsible panel the smallest is its collapsed size, so Home
// collapses it, as the APG allows), and Enter to collapse or restore it. The layout maths are adapted from the Solid port of a resizable panel group in solid-bedrock
// (`src/resizable/utils/layout.ts`), which does what Ark UI's Splitter, PaneForge and react-resizable-panels do.
//
// The platform has nothing for this: CSS `resize` resizes one element from a corner grip, with no keyboard path
// and no ARIA. The sizes are applied as each panel's flex grow factor on a zero basis, so they are percentages
// of the space the panels share and handles of any thickness need no subtracting. The maths and the pointer drag
// are in ../internal/impl/splitter.ts.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import {
  mergePropsExcept,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import {
  encodePanel,
  isCollapsed,
  resolveLayout,
  initialLayout,
  sameSizes,
  handleLimit,
  keyLayout,
  collapseTarget,
  toggleCollapse,
  restoreSizeFor,
  rememberCollapsed,
  panelIds,
  panelIndex,
  handleBefore,
  roundSize,
  panelGrow,
  isRightToLeft,
  createSplitterRegistry,
  createSplitterDrag,
} from "../../src/internal/impl/splitter.ts";
import { type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type SplitterOrientation = "horizontal" | "vertical";

// What changed the sizes: a handle dragged, a key on a handle (arrows, Home, End, Enter), or a double-click that
// put the default sizes back.
export type SplitterChangeReason = "drag" | "keyboard" | "reset";

export type SplitterChangeDetails = { reason: SplitterChangeReason };

// What a panel declares, as the root reads it from the panel's element.
export type SplitterPanelSpec = import("../../src/internal/impl/splitter.ts").SplitterPanelSpec;

// The root's panels and handles, in document order: each handle with the index of the panel before it.
export type SplitterItems = import("../../src/internal/impl/splitter.ts").SplitterItems;

type SplitterRestore = import("../../src/internal/impl/splitter.ts").SplitterRestore;

export type SplitterContext = {
  orientation: SplitterOrientation;
  disabled: boolean;
  // The id of the handle being dragged, else "".
  draggingHandle: string;
  // The panels and handles, read from the DOM.
  items: SplitterItems;
  // One size per panel in `items.panels`, in percent, summing to 100.
  layout: number[];
  // Panel `id`'s element has the DOM id `${idPrefix}-${id}`.
  idPrefix: string;
  keyboardStep: number;
  change: (next: number[], reason: SplitterChangeReason) => void;
  toggle: (index: number) => void;
  reset: () => void;
  setRoot: (element: HTMLElement) => void;
};

export const splitter = createContext<Accessor<SplitterContext>>();

export type SplitterRootProps = {
  // Side by side (`horizontal`, the handles are vertical bars) or stacked (`vertical`). Default: horizontal.
  orientation?: SplitterOrientation;
  // One size per panel, in percent, in the panels' document order. A list that doesn't have one size per panel is
  // ignored (the panels' default sizes apply); one that doesn't sum to 100 or breaks a panel's bounds is corrected.
  sizes?: number[];
  // The sizes to start with, as `sizes`. Without them each panel starts at its `defaultSize`, and the panels
  // without one share what is left equally.
  defaultSizes?: number[];
  // Every change: each move of a drag, each key.
  onSizesChange?: (sizes: number[], details: SplitterChangeDetails) => void;
  // When a change is final: on release after a drag, and on each key. Where to save a layout.
  onSizesCommitted?: (sizes: number[], details: SplitterChangeDetails) => void;
  // How far an arrow key moves a handle, in percent. Default: 10.
  keyboardStep?: number;
  // The handles ignore the pointer and the keys and leave the tab order. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function SplitterRoot(props: SplitterRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`), never in the one that resizes the panels:
  // a handler that saves (an action that awaits) holds its change until the answer lands, and the panels would be
  // held with it.
  const emit = action(function* (
    next: number[],
    reason: SplitterChangeReason,
  ): Generator<unknown, void, any> {
    const ids = panelIds(panels());
    setRestore(rememberCollapsed(restore(), panels(), layout(), next));
    setDraft([...next]);
    setDraftIds(ids);
    setOwnSizes([...next]);
    setOwnIds(ids);
    if (props.onSizesChange) {
      const report = props.onSizesChange;
      onFlush(() => {
        report([...next], { reason: reason });
      });
    }
  });
  const endDraft = action(function* (next: number[]): Generator<unknown, void, any> {
    // Tested through a local: narrowing `draft` itself would type the write below (rx-tsc).
    const shown = draft();
    if (shown !== undefined && sameSizes(shown, next)) {
      setDraft(undefined);
    }
  });
  // The draft is cleared in a change of its own right after the owner's commit handler has run (a nested
  // `onFlush`), never in the owner's change: a write there would join its hold.
  const commit = action(function* (
    next: number[],
    reason: SplitterChangeReason,
  ): Generator<unknown, void, any> {
    const report = props.onSizesCommitted;
    onFlush(() => {
      if (report) {
        report([...next], { reason: reason });
      }
      onFlush(() => {
        endDraft(next);
      });
    });
  });
  const change = action(function* (
    next: number[],
    reason: SplitterChangeReason,
  ): Generator<unknown, void, any> {
    if (givenDisabled() || sameSizes(next, layout())) {
      return;
    }
    emit(next, reason);
    commit(next, reason);
  });
  const toggle = action(function* (index: number): Generator<unknown, void, any> {
    const spec = panels()[index];
    if (spec === undefined) {
      return;
    }
    change(toggleCollapse(layout(), panels(), index, restoreSizeFor(restore(), spec.id)), "keyboard");
  });
  const reset = action(function* (): Generator<unknown, void, any> {
    change(initialLayout(panels(), props.defaultSizes), "reset");
  });
  const pointerChange = action(function* (next: number[]): Generator<unknown, void, any> {
    emit(next, "drag");
  });
  const pointerCommit = action(function* (next: number[]): Generator<unknown, void, any> {
    commit(next, "drag");
  });
  const setDragging = action(function* (handle: string): Generator<unknown, void, any> {
    setDraggingHandle(handle);
  });
  const writeRoot = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setRootSignal(element);
  });
  const [root, setRootSignal] = createSignal<HTMLElement | undefined>(undefined);
  // The root's own layout, and the ids of the panels it was for: a panel added or removed after mount then keeps
  // the others' sizes. `defaultSizes` is positional (no ids). Seeded with a copy: a list source aliases its seed.
  const [ownSizes, setOwnSizes] = createSignal<number[] | undefined>(
    untrack(() => (props.defaultSizes === undefined ? undefined : [...props.defaultSizes])),
  );
  const [ownIds, setOwnIds] = createSignal<string[]>([]);
  // The layout this splitter moved to and is showing until its owner has answered the commit, as Slider does: an
  // owner that writes `sizes` only in `onSizesCommitted` still sees the handle follow the pointer, then sees what it
  // decided.
  const [draft, setDraft] = createSignal<number[] | undefined>(undefined);
  const [draftIds, setDraftIds] = createSignal<string[]>([]);
  const [draggingHandle, setDraggingHandle] = createSignal("");
  // Each collapsed panel's size before it collapsed, for Enter to restore.
  const [restore, setRestore] = createSignal<SplitterRestore[]>([]);
  const items = createSplitterRegistry(root);
  const panels = createMemo(() => items().panels);
  // `sizes` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: SplitterRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["sizes", "disabled"],
    ["disabled"],
  );
  const givenSizes = createMemo(() => safe.sizes);
  const givenDisabled = createMemo(() => latest(() => safe.disabled ?? false));
  const current = createMemo(() =>
    givenSizes() !== undefined
      ? resolveLayout(givenSizes(), [], panels())
      : resolveLayout(ownSizes(), ownIds(), panels()),
  );
  const layout = createMemo(() =>
    draft() !== undefined ? resolveLayout(draft(), draftIds(), panels()) : current(),
  );
  const axis = createMemo(() => latest(() => props.orientation) ?? "horizontal");
  const step = createMemo(() => latest(() => props.keyboardStep) ?? 10);
  const idPrefix = createId("splitter");
  const setRoot = createRef(writeRoot);
  createSplitterDrag(
    root,
    createMemo(() => ({ layout: layout(), items: items(), orientation: axis(), disabled: givenDisabled() })),
    pointerChange,
    pointerCommit,
    setDragging,
  );
  const self = createMemo(() =>
    latest(() => ({
      orientation: axis(),
      disabled: givenDisabled(),
      draggingHandle: draggingHandle(),
      items: items(),
      layout: layout(),
      idPrefix: idPrefix,
      keyboardStep: step(),
      change: change,
      toggle: toggle,
      reset: reset,
      setRoot: setRoot,
    })),
  );
  const own = splitterRoot(self);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "orientation",
        "sizes",
        "defaultSizes",
        "onSizesChange",
        "onSizesCommitted",
        "keyboardStep",
        "disabled",
      ]),
    ),
  );
  return (
    <SplitterProvider value={self}>
      <div {...merged()}>{safe.children}</div>
    </SplitterProvider>
  );
}

// The group. It is a flex container in the orientation's direction (written inline: the panels' sizes are flex
// grow factors, which mean nothing without it, and a direction that disagreed with `orientation` would turn the
// keys and the drag the wrong way).
export function splitterRoot(c: Accessor<SplitterContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "data-bisque-splitter-root": "",
    "data-orientation": c().orientation,
    "data-dragging": c().draggingHandle !== "" ? "" : undefined,
    "data-disabled": c().disabled ? "" : undefined,
    style: { display: "flex", "flex-direction": c().orientation === "vertical" ? "column" : "row" },
    ref: c().setRoot,
  }));
}

export type SplitterPanelProps = {
  // The panel's key: what the root knows it by, and (prefixed) its element's id.
  id: string;
  // Percent of the group. Without one, the panel shares what the panels with a default leave.
  defaultSize?: number;
  // The smallest the panel can be, in percent. Default: 0.
  minSize?: number;
  // The largest the panel can be, in percent. Default: 100.
  maxSize?: number;
  // The panel can collapse to `collapsedSize`: dragged past halfway below its minimum, an arrow key at its
  // minimum, Home on the handle after it, or Enter on the handle beside it. Default: false.
  collapsible?: boolean;
  // The panel's size when collapsed, in percent, at most `minSize`. Default: 0.
  collapsedSize?: number;
  // Called when the panel collapses, by any means.
  onCollapse?: () => void;
  // Called when a collapsed panel opens again, by any means.
  onExpand?: () => void;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "id">;

// A panel. Its size is its flex grow factor on a zero basis (`flex: <size> 1 0px`), so the sizes are
// percentages of the space the panels share; `min-width: 0` (`min-height` stacked) lets it shrink below its
// content's width, which a flex item otherwise refuses. What overflows is the consumer's to decide (`overflow`).
export function splitterPanel(
  c: Accessor<SplitterContext>,
  id: Accessor<string>,
  defaultSize: Accessor<number | undefined>,
  minSize: Accessor<number>,
  maxSize: Accessor<number>,
  collapsible: Accessor<boolean>,
  collapsedSize: Accessor<number>,
): Accessor<PartProps> {
  const index = createMemo(() => panelIndex(c().items.panels, id()));
  const size = createMemo(() => (index() >= 0 ? c().layout[index()] : undefined));
  const collapsed = createMemo(() => index() >= 0 && isCollapsed(size(), c().items.panels[index()]));
  const vertical = createMemo(() => c().orientation === "vertical");
  return createMemo<PartProps>(() => ({
    id: `${c().idPrefix}-${id()}`,
    "data-bisque-splitter-panel": encodePanel(
      id(),
      defaultSize(),
      minSize(),
      maxSize(),
      collapsible(),
      collapsedSize(),
    ),
    "data-orientation": c().orientation,
    "data-collapsed": collapsed() ? "" : undefined,
    style: vertical()
      ? { flex: `${panelGrow(size(), defaultSize())} 1 0px`, "min-height": "0" }
      : { flex: `${panelGrow(size(), defaultSize())} 1 0px`, "min-width": "0" },
  }));
}

export function SplitterPanel(props: SplitterPanelProps) {
  const c = useContext(splitter);
  const id = createMemo(() => props.id);
  const index = createMemo(() => panelIndex(c().items.panels, id()));
  // Undefined until the root has read this panel: the first state seen is not a change.
  const known = createMemo(() =>
    index() >= 0 ? isCollapsed(c().layout[index()], c().items.panels[index()]) : undefined,
  );
  const [seen, setSeen] = createSignal<boolean | undefined>(undefined);
  const own = splitterPanel(
    c,
    id,
    createMemo(() => props.defaultSize),
    createMemo(() => (props.minSize === undefined ? 0 : props.minSize)),
    createMemo(() => (props.maxSize === undefined ? 100 : props.maxSize)),
    createMemo(() => (props.collapsible === undefined ? false : props.collapsible)),
    createMemo(() => (props.collapsedSize === undefined ? 0 : props.collapsedSize)),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, [
        "id",
        "defaultSize",
        "minSize",
        "maxSize",
        "collapsible",
        "collapsedSize",
        "onCollapse",
        "onExpand",
      ]),
    ),
  );
  watch(
    () => [known()] as const,
    ([$0]) => {
      const previous = seen();
      setSeen($0);
      if (previous !== undefined && $0 !== undefined && previous !== $0) {
        const report = $0 ? props.onCollapse : props.onExpand;
        if (report) {
          onFlush(() => {
            report();
          });
        }
      }
    },
  );
  return <div {...merged()}>{props.children}</div>;
}

export type SplitterHandleProps = {
  // This handle alone ignores the pointer and the keys. Default: false.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// A handle between two panels: a focusable `separator` whose value is the size of the panel before it, which it
// controls. Its `aria-orientation` is the bar's own: `vertical` between side-by-side panels. `handle` is an id
// unique to the handle, which the root finds it by.
export function splitterHandle(
  c: Accessor<SplitterContext>,
  handle: Accessor<string>,
  disabled: Accessor<boolean>,
): Accessor<PartProps> {
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (
      isDisabled() ||
      !valid() ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    if (event.key === "Enter") {
      const target = collapseTarget(c().items.panels, index());
      if (target < 0) {
        return;
      }
      event.preventDefault();
      c().toggle(target);
      return;
    }
    const next = keyLayout(
      event.key,
      c().layout,
      c().items.panels,
      index(),
      c().keyboardStep,
      c().orientation,
      isRightToLeft(event.currentTarget),
    );
    if (next === null) {
      return;
    }
    event.preventDefault();
    c().change(next, "keyboard");
  });
  const doubleClick = action(function* (): Generator<unknown, void, any> {
    if (!isDisabled()) {
      c().reset();
    }
  });
  const index = createMemo(() => handleBefore(c().items, handle()));
  const valid = createMemo(() => index() >= 0 && c().layout.length === c().items.panels.length);
  // Numbers, not a pair: a new array each run would never compare equal.
  const low = createMemo(() =>
    valid() ? handleLimit(c().layout, c().items.panels, index(), "min") : undefined,
  );
  const high = createMemo(() =>
    valid() ? handleLimit(c().layout, c().items.panels, index(), "max") : undefined,
  );
  const isDisabled = createMemo(() => disabled() || c().disabled);
  return createMemo<PartProps>(() => ({
    role: "separator",
    tabindex: isDisabled() ? undefined : 0,
    "data-bisque-splitter-handle": handle(),
    "aria-orientation": c().orientation === "horizontal" ? "vertical" : "horizontal",
    "aria-controls": valid() ? `${c().idPrefix}-${c().items.panels[index()].id}` : undefined,
    "aria-valuenow": valid() ? roundSize(c().layout[index()]) : undefined,
    "aria-valuemin": low(),
    "aria-valuemax": high(),
    "aria-disabled": isDisabled() ? "true" : undefined,
    "data-orientation": c().orientation,
    "data-dragging": c().draggingHandle === handle() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    style: { "touch-action": "none" },
    onKeyDown: keyDown,
    onDblClick: doubleClick,
  }));
}

export function SplitterHandle(props: SplitterHandleProps) {
  const c = useContext(splitter);
  const handle = createId("splitter-handle");
  const own = splitterHandle(
    c,
    () => handle,
    createMemo(() => latest(() => (props.disabled === undefined ? false : props.disabled))),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["disabled"])));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const SplitterProvider = splitter;
