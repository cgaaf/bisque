// Generated from src/scroll-area/scroll-area.rx: change that.

import { Show, action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept } from "../../src/internal/impl/props.ts";
import {
  createScrollMetrics,
  setScrollPosition,
  capturePointer,
  releasePointer,
} from "../../src/internal/impl/scroll-area.ts";
import { type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type ScrollAreaOrientation = "vertical" | "horizontal";

export type ScrollAreaContext = {
  // The viewport's real scroll position and sizes (see createScrollMetrics in ../internal/scroll-area.js).
  top: number;
  left: number;
  maxTop: number;
  maxLeft: number;
  scrollingX: boolean;
  scrollingY: boolean;
  hovering: boolean;
  hasOverflowX: boolean;
  hasOverflowY: boolean;
  overflowXStart: boolean;
  overflowXEnd: boolean;
  overflowYStart: boolean;
  overflowYEnd: boolean;
  // Scrollbar lengths, and each thumb's size and offset along its scrollbar, in px.
  trackX: number;
  trackY: number;
  thumbWidth: number;
  thumbHeight: number;
  thumbX: number;
  thumbY: number;
  cornerWidth: number;
  cornerHeight: number;
  viewport: HTMLElement | undefined;
  setViewport: (element: HTMLElement) => void;
  setScrollbarY: (element: HTMLElement) => void;
  setScrollbarX: (element: HTMLElement) => void;
};

export const scrollArea = createContext<Accessor<ScrollAreaContext>>();

export type ScrollAreaRootProps = {
  // How far from an edge, in px, the content must be scrolled before `data-overflow-*-start`/`-end` appear.
  // Default: 0.
  overflowEdgeThreshold?: number;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value;
}

// The state attributes every part carries.
function overflowState(c: Accessor<ScrollAreaContext>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    "data-has-overflow-x": c().hasOverflowX ? "" : undefined,
    "data-has-overflow-y": c().hasOverflowY ? "" : undefined,
    "data-overflow-x-start": c().overflowXStart ? "" : undefined,
    "data-overflow-x-end": c().overflowXEnd ? "" : undefined,
    "data-overflow-y-start": c().overflowYStart ? "" : undefined,
    "data-overflow-y-end": c().overflowYEnd ? "" : undefined,
  }));
}

export function ScrollAreaRoot(props: ScrollAreaRootProps) {
  const hover = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.pointerType !== "touch") {
      setHovering(true);
    }
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    setHovering(false);
  });
  const setViewport = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeViewport(element);
  });
  const setScrollbarY = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeScrollbarY(element);
  });
  const setScrollbarX = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeScrollbarX(element);
  });
  const [viewport, writeViewport] = createSignal<HTMLElement | undefined>(undefined);
  const [scrollbarY, writeScrollbarY] = createSignal<HTMLElement | undefined>(undefined);
  const [scrollbarX, writeScrollbarX] = createSignal<HTMLElement | undefined>(undefined);
  const [hovering, setHovering] = createSignal(false);
  const m = createScrollMetrics(viewport, scrollbarY, scrollbarX);
  const threshold = createMemo(() => props.overflowEdgeThreshold ?? 0);
  const maxTop = createMemo(() => m.scrollHeight - m.clientHeight);
  const maxLeft = createMemo(() => m.scrollWidth - m.clientWidth);
  const hasY = createMemo(() => maxTop() > 0);
  const hasX = createMemo(() => maxLeft() > 0);
  const top = createMemo(() => clamp(m.top, 0, hasY() ? maxTop() : 0));
  const left = createMemo(() => clamp(m.left, 0, hasX() ? maxLeft() : 0));
  const thumbHeight = createMemo(() =>
    hasY()
      ? clamp(
          (m.trackY * m.clientHeight) / m.scrollHeight,
          MIN_THUMB,
          m.trackY > MIN_THUMB ? m.trackY : MIN_THUMB,
        )
      : 0,
  );
  const thumbWidth = createMemo(() =>
    hasX()
      ? clamp(
          (m.trackX * m.clientWidth) / m.scrollWidth,
          MIN_THUMB,
          m.trackX > MIN_THUMB ? m.trackX : MIN_THUMB,
        )
      : 0,
  );
  const thumbY = createMemo(() =>
    hasY() && m.trackY > thumbHeight() ? ((m.trackY - thumbHeight()) * top()) / maxTop() : 0,
  );
  const thumbX = createMemo(() =>
    hasX() && m.trackX > thumbWidth() ? ((m.trackX - thumbWidth()) * left()) / maxLeft() : 0,
  );
  const self = createMemo(() => ({
    top: top(),
    left: left(),
    maxTop: hasY() ? maxTop() : 0,
    maxLeft: hasX() ? maxLeft() : 0,
    scrollingX: m.scrollingX,
    scrollingY: m.scrollingY,
    hovering: hovering(),
    hasOverflowX: hasX(),
    hasOverflowY: hasY(),
    overflowXStart: hasX() && left() > threshold(),
    overflowXEnd: hasX() && maxLeft() - left() > threshold(),
    overflowYStart: hasY() && top() > threshold(),
    overflowYEnd: hasY() && maxTop() - top() > threshold(),
    trackX: m.trackX,
    trackY: m.trackY,
    thumbWidth: thumbWidth(),
    thumbHeight: thumbHeight(),
    thumbX: thumbX(),
    thumbY: thumbY(),
    cornerWidth: hasX() && hasY() ? m.thicknessY : 0,
    cornerHeight: hasX() && hasY() ? m.thicknessX : 0,
    viewport: viewport(),
    setViewport: setViewport,
    setScrollbarY: setScrollbarY,
    setScrollbarX: setScrollbarX,
  }));
  const state = overflowState(self);
  const own = createMemo(() => ({
    role: "presentation",
    "data-scrolling": m.scrollingX || m.scrollingY ? "" : undefined,
    style: {
      "--scroll-area-corner-width": `${self().cornerWidth}px`,
      "--scroll-area-corner-height": `${self().cornerHeight}px`,
    },
    onPointerEnter: hover,
    onPointerMove: hover,
    onPointerLeave: leave,
    ...state(),
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["overflowEdgeThreshold"])));
  return (
    <ScrollAreaProvider value={self}>
      <div {...merged()}>{props.children}</div>
    </ScrollAreaProvider>
  );
}

// The element that scrolls. Its native scrollbars are hidden (`scrollbar-width: none`); it is focusable while it
// overflows, so the keyboard can scroll it. The distance to each edge is a CSS variable:
// `--scroll-area-overflow-x-start`, `-x-end`, `-y-start`, `-y-end`.
export function scrollAreaViewport(c: Accessor<ScrollAreaContext>): Accessor<PartProps> {
  const state = overflowState(c);
  return createMemo<PartProps>(() => ({
    role: "presentation",
    tabindex: c().hasOverflowX || c().hasOverflowY ? "0" : "-1",
    "data-scrolling": c().scrollingX || c().scrollingY ? "" : undefined,
    style: {
      overflow: "scroll",
      "scrollbar-width": "none",
      "--scroll-area-overflow-x-start": `${c().left}px`,
      "--scroll-area-overflow-x-end": `${c().maxLeft - c().left}px`,
      "--scroll-area-overflow-y-start": `${c().top}px`,
      "--scroll-area-overflow-y-end": `${c().maxTop - c().top}px`,
    },
    ref: c().setViewport,
    ...state(),
  }));
}

export function ScrollAreaViewport(props: DivProps) {
  const c = useContext(scrollArea);
  const own = scrollAreaViewport(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// Wraps the content inside the viewport, at least as wide as the content (`min-width: fit-content`), so
// horizontal overflow is measured.
export function ScrollAreaContent(props: DivProps) {
  const c = useContext(scrollArea);
  const state = overflowState(c);
  const merged = createMemo(() =>
    latest(() =>
      mergeProps({ role: "presentation", style: { "min-width": "fit-content" }, ...state() }, props),
    ),
  );
  return <div {...merged()}>{props.children}</div>;
}

export type ScrollAreaScrollbarContext = {
  orientation: ScrollAreaOrientation;
};

export const scrollAreaScrollbarOptions = createContext<Accessor<ScrollAreaScrollbarContext>>();

export type ScrollAreaScrollbarProps = {
  orientation?: ScrollAreaOrientation;
  // Keep the scrollbar in the DOM while there is nothing to scroll on its axis. Default: false.
  keepMounted?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// Pressing the track scrolls so the thumb centres on the pointer; the wheel over it scrolls the viewport. Its
// thumb's size is `--scroll-area-thumb-height` (vertical) or `--scroll-area-thumb-width` (horizontal).
export function scrollAreaScrollbar(
  c: Accessor<ScrollAreaContext>,
  orientation: Accessor<ScrollAreaOrientation>,
): Accessor<PartProps> {
  const press = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    // The thumb prevents the default of its own presses: those are drags, not jumps.
    if (event.button !== 0 || event.defaultPrevented) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const thumb = vertical() ? c().thumbHeight : c().thumbWidth;
    const room = (vertical() ? c().trackY : c().trackX) - thumb;
    if (room <= 0) {
      return;
    }
    const at = (vertical() ? event.clientY - rect.top : event.clientX - rect.left) - thumb / 2;
    const ratio = clamp(at / room, 0, 1);
    setScrollPosition(c().viewport, vertical() ? "y" : "x", ratio * (vertical() ? c().maxTop : c().maxLeft));
  });
  const wheel = action(function* (event: WheelEvent): Generator<unknown, void, any> {
    const delta = vertical() ? event.deltaY : event.deltaX;
    const position = vertical() ? c().top : c().left;
    const max = vertical() ? c().maxTop : c().maxLeft;
    if (event.ctrlKey || delta === 0) {
      return;
    }
    if ((delta < 0 && position <= 0) || (delta > 0 && position >= max)) {
      return;
    }
    event.preventDefault();
    setScrollPosition(c().viewport, vertical() ? "y" : "x", clamp(position + delta, 0, max));
  });
  const vertical = createMemo(() => orientation() === "vertical");
  const state = overflowState(c);
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    "data-orientation": orientation(),
    "data-hovering": c().hovering ? "" : undefined,
    "data-scrolling": (vertical() ? c().scrollingY : c().scrollingX) ? "" : undefined,
    style: vertical()
      ? { "--scroll-area-thumb-height": `${c().thumbHeight}px` }
      : { "--scroll-area-thumb-width": `${c().thumbWidth}px` },
    ref: vertical() ? c().setScrollbarY : c().setScrollbarX,
    onPointerDown: press,
    onWheel: wheel,
    ...state(),
  }));
}

export function ScrollAreaScrollbar(props: ScrollAreaScrollbarProps) {
  const c = useContext(scrollArea);
  const axis = createMemo(() => latest(() => props.orientation) ?? "vertical");
  const own = scrollAreaScrollbar(c, axis);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["orientation", "keepMounted"])),
  );
  return (
    <ScrollAreaScrollbarOptionsProvider value={createMemo(() => ({ orientation: axis() }))}>
      <Show
        when={(props.keepMounted ?? false) || (axis() === "vertical" ? c().hasOverflowY : c().hasOverflowX)}
      >
        <div {...merged()}>{props.children}</div>
      </Show>
    </ScrollAreaScrollbarOptionsProvider>
  );
}

// Sized and moved along its scrollbar from the viewport's scroll position; drag it to scroll.
export function scrollAreaThumb(
  c: Accessor<ScrollAreaContext>,
  orientation: Accessor<ScrollAreaOrientation>,
): Accessor<PartProps> {
  const down = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    setPointer(event.pointerId);
    setStartPointer(vertical() ? event.clientY : event.clientX);
    setStartScroll(vertical() ? c().top : c().left);
    capturePointer(event.currentTarget, event.pointerId);
  });
  const move = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.pointerId !== pointer()) {
      return;
    }
    const room = vertical() ? c().trackY - c().thumbHeight : c().trackX - c().thumbWidth;
    if (room <= 0) {
      return;
    }
    event.preventDefault();
    const delta = (vertical() ? event.clientY : event.clientX) - startPointer();
    const max = vertical() ? c().maxTop : c().maxLeft;
    setScrollPosition(
      c().viewport,
      vertical() ? "y" : "x",
      clamp(startScroll() + (delta / room) * max, 0, max),
    );
  });
  const up = action(function* (
    event: PointerEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (event.pointerId !== pointer()) {
      return;
    }
    setPointer(-1);
    releasePointer(event.currentTarget, event.pointerId);
  });
  const [pointer, setPointer] = createSignal(-1);
  const [startPointer, setStartPointer] = createSignal(0);
  const [startScroll, setStartScroll] = createSignal(0);
  const vertical = createMemo(() => orientation() === "vertical");
  return createMemo<PartProps>(() => ({
    "data-orientation": orientation(),
    "data-scrolling": (vertical() ? c().scrollingY : c().scrollingX) ? "" : undefined,
    style: vertical()
      ? { height: "var(--scroll-area-thumb-height)", transform: `translate3d(0px, ${c().thumbY}px, 0px)` }
      : { width: "var(--scroll-area-thumb-width)", transform: `translate3d(${c().thumbX}px, 0px, 0px)` },
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
  }));
}

export function ScrollAreaThumb(props: DivProps) {
  const c = useContext(scrollArea);
  const s = useContext(scrollAreaScrollbarOptions);
  const own = scrollAreaThumb(
    c,
    createMemo(() => s().orientation),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// Fills the gap where the two scrollbars meet. Rendered only while both are. Sized from the scrollbars'
// thickness, also exposed on the root as `--scroll-area-corner-width` and `--scroll-area-corner-height`.
export function ScrollAreaCorner(props: DivProps) {
  const c = useContext(scrollArea);
  const merged = createMemo(() =>
    latest(() =>
      mergeProps({ style: { width: `${c().cornerWidth}px`, height: `${c().cornerHeight}px` } }, props),
    ),
  );
  return (
    <Show when={c().hasOverflowX && c().hasOverflowY}>
      <div {...merged()}>{props.children}</div>
    </Show>
  );
}

// The smallest a thumb gets, in px, however long the content.
const MIN_THUMB = 16;

// A context is its own provider. These are names JSX takes for a component.
const ScrollAreaProvider = scrollArea;
const ScrollAreaScrollbarOptionsProvider = scrollAreaScrollbarOptions;
