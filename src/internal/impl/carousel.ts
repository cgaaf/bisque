// A carousel's slides, read from the page, and its page kept in step with the scroll position of its viewport.
// Scrolling, swiping and snapping are the browser's. `../carousel.d.rx` declares how `.rx` may call it.
//
// Who scrolls when is checked in specs/CarouselScroll.tla.
import { createEffect, createSignal, untrack, type Accessor } from "solid-js";

export type CarouselAlign = "start" | "center" | "end";
export type CarouselLayout = {
  slides: HTMLElement[];
  /** Each slide's page, from 1. */
  pageOf: number[];
  /** How far the page goes on after its first slide, where that slide snaps for all of it: in the middle. */
  reach: number[];
  pageCount: number;
};
export type CarouselOptions = {
  page: number;
  vertical: boolean;
  slidesPerPage: number | "auto";
  align: CarouselAlign;
};

const SLIDE = "data-bisque-slide";
const NONE: CarouselLayout = { slides: [], pageOf: [], reach: [], pageCount: 0 };

const same = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((value, i) => value === b[i]);

export function prefersReducedMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A length of CSS with percentages of `room`, in pixels. */
function resolve(value: string, room: number): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position: fixed; visibility: hidden; width: ${room}px`;
  const inner = probe.appendChild(document.createElement("div"));
  inner.style.width = value;
  document.body.append(probe);
  const { width } = inner.getBoundingClientRect();
  probe.remove();
  return width;
}

/** Positions along the axis the viewport scrolls in, from where its content starts: rightmost for right-to-left text. */
function along(viewport: HTMLElement, vertical: boolean) {
  const backwards = !vertical && getComputedStyle(viewport).direction === "rtl";
  const [before, after] = vertical ? ["top", "bottom"] : backwards ? ["right", "left"] : ["left", "right"];
  const room = vertical ? viewport.clientHeight : viewport.clientWidth;
  /** A scroll margin or padding, before or after. */
  const inset = (element: HTMLElement, kind: "margin" | "padding", side: "before" | "after") => {
    const value = getComputedStyle(element).getPropertyValue(
      `scroll-${kind}-${side === "before" ? before : after}`,
    );
    return /^(auto|[\d.]+px)$/.test(value) ? Number.parseFloat(value) || 0 : resolve(value, room);
  };
  const at = () => (vertical ? viewport.scrollTop : Math.abs(viewport.scrollLeft));
  return {
    at,
    room,
    inset,
    most: vertical
      ? viewport.scrollHeight - viewport.clientHeight
      : viewport.scrollWidth - viewport.clientWidth,
    span(slide: HTMLElement): { start: number; end: number } {
      const box = slide.getBoundingClientRect();
      const frame = viewport.getBoundingClientRect();
      const start = vertical
        ? box.top - frame.top - viewport.clientTop
        : backwards
          ? frame.right - viewport.clientLeft - box.right
          : box.left - frame.left - viewport.clientLeft;
      return { start: start + at(), end: start + at() + (vertical ? box.height : box.width) };
    },
    to(position: number, behavior: ScrollBehavior): void {
      viewport.scrollTo({ [vertical ? "top" : "left"]: backwards ? -position : position, behavior });
    },
  };
}

/** The slides, and where the viewport is scrolled to for each page: where the browser snaps to it. */
function measure(viewport: HTMLElement, { vertical, slidesPerPage, align }: CarouselOptions) {
  const axis = along(viewport, vertical);
  const slides = [...viewport.querySelectorAll<HTMLElement>(`[${SLIDE}]`)].filter(
    // Those of a carousel inside a slide are its own.
    (slide) => slide.closest("[data-bisque-carousel]") === viewport,
  );
  const spans = slides.map((slide) => axis.span(slide));
  const fitting = spans.findLastIndex(({ end }) => end - spans[0].start <= axis.room + 1);
  const size = slidesPerPage === "auto" ? Math.max(1, fitting + 1) : slidesPerPage;
  const stops: number[] = [];
  const pageOf: number[] = [];
  const reach: number[] = [];
  const before = axis.inset(viewport, "padding", "before");
  const after = axis.room - axis.inset(viewport, "padding", "after");
  for (let i = 0; i < slides.length; i += size) {
    const last = Math.min(i + size, slides.length) - 1;
    const { start } = spans[i];
    const { end } = spans[last];
    const wanted =
      align === "start"
        ? start - axis.inset(slides[i], "margin", "before") - before
        : align === "end"
          ? end + axis.inset(slides[last], "margin", "after") - after
          : (start + end) / 2 - (before + after) / 2;
    const stop = Math.min(axis.most, Math.max(0, wanted));
    // Pages that can't be scrolled to on their own are one, such as the last few slides.
    if (stops.length === 0 || stop - stops.at(-1)! >= 1) stops.push(stop);
    for (let j = i; j <= last; j++) {
      pageOf.push(stops.length);
      reach.push(j === i && align === "center" ? Math.round(end - spans[i].end) : 0);
    }
  }
  return { layout: { slides, pageOf, reach, pageCount: stops.length }, stops };
}

/**
 * The slides and their pages. Scrolls to `page` when that changes, and calls `onPage` when a person scrolls to another:
 * an owner that doesn't take that page has the viewport scrolled back.
 */
export function createCarousel(
  viewport: Accessor<HTMLElement | undefined>,
  options: Accessor<CarouselOptions>,
  onPage: (page: number) => void,
): Accessor<CarouselLayout> {
  const [layout, setLayout] = createSignal<CarouselLayout>(NONE, {
    equals: (a, b) =>
      a.pageCount === b.pageCount &&
      same(a.slides, b.slides) &&
      same(a.pageOf, b.pageOf) &&
      same(a.reach, b.reach),
  });
  let stops: number[] = [];
  let page = 1;
  // As in the model: where a scroll of ours is going, and what the owner was last told of.
  let aim = 0;
  let asked = 0;
  let scrolling = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const axis = () => along(untrack(viewport)!, untrack(options).vertical);
  const nearest = () => {
    const at = axis().at();
    let best = 0;
    for (let i = 1; i < stops.length; i++) {
      if (Math.abs(stops[i] - at) < Math.abs(stops[best] - at)) best = i;
    }
    return best + 1;
  };
  const isAt = (wanted: number) => Math.abs(axis().at() - stops[wanted - 1]) < 2;
  const go = (wanted: number, behavior: ScrollBehavior) => {
    asked = 0;
    aim = 0;
    if (stops[wanted - 1] === undefined || isAt(wanted)) return;
    // An instant scroll is over at once.
    if (behavior === "smooth" && !prefersReducedMotion()) aim = wanted;
    axis().to(stops[wanted - 1], aim ? "smooth" : "instant");
  };
  const tell = (seen: number) => {
    asked = seen;
    onPage(seen);
  };
  const settle = () => {
    const seen = nearest();
    if (aim && seen !== aim) return go(aim, "smooth");
    aim = 0;
    if (seen === page) asked = 0;
    else if (seen === asked) go(page, "smooth");
    else {
      tell(seen);
      timer = setTimeout(() => {
        if (!scrolling && !aim) settle();
      });
    }
  };

  createEffect(
    () => [viewport(), options()] as const,
    ([el, current]) => {
      if (!el) return;
      let live = true;
      const read = () => {
        if (!live) return;
        const found = measure(el, current);
        const moved = !same(found.stops, stops);
        stops = found.stops;
        setLayout(found.layout);
        // The slides moved, not the person.
        if (moved && !aim && !scrolling) go(page, "instant");
      };
      queueMicrotask(read);
      const sizes = new ResizeObserver(read);
      sizes.observe(el);
      const observe = () => {
        for (const slide of el.querySelectorAll(`[${SLIDE}]`)) sizes.observe(slide);
      };
      observe();
      const added = new MutationObserver(() => {
        observe();
        read();
      });
      added.observe(el, { childList: true, subtree: true });
      return () => {
        live = false;
        sizes.disconnect();
        added.disconnect();
      };
    },
  );

  createEffect(
    () => options().page,
    (next) => {
      if (next === page) return;
      page = next;
      // A person's own scroll brought it: that goes on.
      if (page === asked) asked = 0;
      else go(page, "smooth");
    },
  );

  const scrolled = () => {
    scrolling = true;
    const seen = nearest();
    if (!aim && stops.length > 0 && seen !== page && seen !== asked) tell(seen);
  };
  const ended = () => {
    scrolling = false;
    if (stops.length > 0) settle();
  };
  // A person takes over from a scroll of ours.
  const held = () => void (aim = 0);
  const wheel = (event: WheelEvent) => {
    const isAcross = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (isAcross !== untrack(options).vertical) held();
  };

  createEffect(
    () => viewport(),
    (el) => {
      if (!el) return;
      const passive = { passive: true };
      el.addEventListener("scroll", scrolled, passive);
      el.addEventListener("scrollend", ended);
      el.addEventListener("touchstart", held, passive);
      el.addEventListener("wheel", wheel, passive);
      return () => {
        clearTimeout(timer);
        el.removeEventListener("scroll", scrolled);
        el.removeEventListener("scrollend", ended);
        el.removeEventListener("touchstart", held);
        el.removeEventListener("wheel", wheel);
      };
    },
  );
  return layout;
}

/**
 * Calls `onTurn` every `interval` milliseconds while `playing`, from when `page` last changed. It waits while the pointer
 * is over `root`, the tab is hidden or `root` is out of view: returns whether one of those is so.
 */
export function createRotation(
  root: Accessor<HTMLElement | undefined>,
  playing: Accessor<boolean>,
  interval: Accessor<number>,
  page: Accessor<number>,
  onTurn: () => void,
): Accessor<boolean> {
  const [away, setAway] = createSignal(false);
  createEffect(
    () => root(),
    (el) => {
      if (!el) return;
      let over = false;
      let seen = true;
      const update = () => setAway(over || !seen || document.hidden);
      const pointer = (event: PointerEvent) => {
        // A finger is over it as long as it is down.
        over = event.type === "pointerenter";
        update();
      };
      const view = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        update();
      });
      view.observe(el);
      el.addEventListener("pointerenter", pointer);
      el.addEventListener("pointerleave", pointer);
      document.addEventListener("visibilitychange", update);
      return () => {
        view.disconnect();
        el.removeEventListener("pointerenter", pointer);
        el.removeEventListener("pointerleave", pointer);
        document.removeEventListener("visibilitychange", update);
      };
    },
  );
  createEffect(
    () => [playing() && !away(), interval(), page()] as const,
    ([isTurning, time]) => {
      if (!isTurning) return;
      const timer = setTimeout(onTurn, time);
      return () => clearTimeout(timer);
    },
  );
  return away;
}

/** Whether focus came by keyboard, or in a way that shows like it. */
export function isFocusVisible(event: FocusEvent): boolean {
  return event.target instanceof Element && event.target.matches(":focus-visible");
}
