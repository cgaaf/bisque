// Generated from src/carousel/carousel.rx: change that.

// Slides shown a page at a time. The viewport scrolls and snaps natively, so swipes, trackpads and the scrollbar work,
// and so does the page before any script runs. The library reads which page is showing and scrolls to another: for
// the buttons, the indicators, the arrow keys, rotation and the owner.
import {
  action,
  createContext,
  createMemo,
  createSignal,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import {
  createCarousel,
  createRotation,
  prefersReducedMotion,
  isFocusVisible,
} from "../../src/internal/impl/carousel.ts";
import type { CarouselAlign, CarouselLayout } from "../../src/internal/carousel.d.ts";
import { type ButtonProps, type DivProps, type PartProps } from "../types.tsx";

export type CarouselOrientation = "horizontal" | "vertical";

export type CarouselContext = {
  // The page showing, from 1.
  page: number;
  // 0 until the slides are measured.
  pageCount: number;
  // The slides, and which page each is on.
  layout: CarouselLayout;
  // What Previous and Next go to.
  previous: number | undefined;
  next: number | undefined;
  orientation: CarouselOrientation;
  align: CarouselAlign;
  // It goes through the pages on its own.
  playing: boolean;
  // It would, but the pointer is over it, the tab is hidden, or it is out of view.
  paused: boolean;
  viewportId: string;
  getSlideLabel: (index: number, count: number) => string;
  // Goes to a page for a person, which stops rotation.
  goTo: (page: number) => void;
  setPlaying: (playing: boolean) => void;
  setViewport: (element: HTMLElement) => void;
};

export const carousel = createContext<Accessor<CarouselContext>>();

export type CarouselRootProps = {
  // The page showing, from 1.
  page?: number;
  // Default: 1.
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  // How many slides make a page, or "auto" for as many as fit. Default: 1.
  slidesPerPage?: number | "auto";
  // Where a page comes to rest in the viewport. Default: "start".
  align?: CarouselAlign;
  // Next on the last page goes back to the first, and Previous on the first to the last. Default: false.
  loop?: boolean;
  // Whether it goes through the pages on its own.
  playing?: boolean;
  // Not when the person prefers less motion. Default: false.
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  // How long each page shows then, in milliseconds. Default: 5000.
  interval?: number;
  // Default: "horizontal".
  orientation?: CarouselOrientation;
  // Names each slide for screen readers. Default: "2 of 5".
  getSlideLabel?: (index: number, count: number) => string;
} & DivProps;

function slideLabel(index: number, count: number): string {
  return `${index + 1} of ${count}`;
}

export function CarouselRoot(props: CarouselRootProps) {
  const change = action(function* (page: number): Generator<unknown, void, any> {
    if (page === wanted()) {
      return;
    }
    setUncontrolled(page);
    if (props.onPageChange) {
      const report = props.onPageChange;
      onFlush(() => {
        report(page);
      });
    }
  });
  const setPlaying = action(function* (playing: boolean): Generator<unknown, void, any> {
    if (playing === isPlaying()) {
      return;
    }
    setStarted(playing);
    if (props.onPlayingChange) {
      const report = props.onPlayingChange;
      onFlush(() => {
        report(playing);
      });
    }
  });
  const goTo = action(function* (page: number): Generator<unknown, void, any> {
    change(page);
    setPlaying(false);
  });
  // Rotation goes round, whether the buttons do or not.
  const turn = action(function* (): Generator<unknown, void, any> {
    change(page() < count() ? page() + 1 : 1);
  });
  // The keyboard moving in stops it: what is being read or used must stay.
  const focusIn = action(function* (event: FocusEvent): Generator<unknown, void, any> {
    if (isFocusVisible(event)) {
      setPlaying(false);
    }
  });
  const writeRoot = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setRootSignal(element);
  });
  const writeViewport = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setViewportSignal(element);
  });
  const [uncontrolled, setUncontrolled] = createSignal<number>(untrack(() => props.defaultPage ?? 1));
  const [started, setStarted] = createSignal<boolean>(
    untrack(() => (props.defaultPlaying ?? false) && !prefersReducedMotion()),
  );
  const [root, setRootSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [viewport, setViewportSignal] = createSignal<HTMLElement | undefined>(undefined);
  const viewportId = createId("carousel");
  // Often read from an answer that can fail: that is the app's to show.
  const safe: CarouselRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["page", "playing"],
    ["page", "playing"],
  );
  const wanted = createMemo(() => latest(() => safe.page) ?? uncontrolled());
  const isPlaying = createMemo(() => latest(() => safe.playing) ?? started());
  const loops = createMemo(() => latest(() => props.loop) ?? false);
  const orientation = createMemo(() => latest(() => props.orientation) ?? "horizontal");
  const align = createMemo(() => latest(() => props.align) ?? "start");
  const slidesPerPage = createMemo(() => latest(() => props.slidesPerPage) ?? 1);
  const interval = createMemo(() => latest(() => props.interval) ?? 5000);
  const getSlideLabel = createMemo(() => latest(() => props.getSlideLabel) ?? slideLabel);
  const options = createMemo(() => ({
    page: wanted(),
    vertical: orientation() === "vertical",
    slidesPerPage: slidesPerPage(),
    align: align(),
  }));
  const layout = createCarousel(viewport, options, goTo);
  const count = createMemo(() => layout().pageCount);
  const page = createMemo(() => (count() > 0 && wanted() > count() ? count() : wanted()));
  const previous = createMemo(() => (page() > 1 ? page() - 1 : loops() && count() > 1 ? count() : undefined));
  const next = createMemo(() => (page() < count() ? page() + 1 : loops() && count() > 1 ? 1 : undefined));
  const paused = createRotation(
    root,
    createMemo(() => isPlaying() && count() > 1),
    interval,
    page,
    turn,
  );
  const setRoot = createRef(writeRoot);
  const setViewport = createRef(writeViewport);
  const own = createMemo(() => ({
    role: "region",
    "aria-roledescription": "carousel",
    "data-orientation": orientation(),
    "data-playing": isPlaying() ? "" : undefined,
    "data-paused": isPlaying() && paused() ? "" : undefined,
    style: { "--carousel-interval": `${interval()}ms` },
    ref: setRoot,
    onFocusIn: focusIn,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "page",
        "defaultPage",
        "onPageChange",
        "slidesPerPage",
        "align",
        "loop",
        "playing",
        "defaultPlaying",
        "onPlayingChange",
        "interval",
        "orientation",
        "getSlideLabel",
      ]),
    ),
  );
  return (
    <CarouselProvider
      value={createMemo(() => ({
        page: page(),
        pageCount: count(),
        layout: layout(),
        previous: previous(),
        next: next(),
        orientation: orientation(),
        align: align(),
        playing: isPlaying(),
        paused: paused(),
        viewportId: viewportId,
        getSlideLabel: getSlideLabel(),
        goTo: goTo,
        setPlaying: setPlaying,
        setViewport: setViewport,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </CarouselProvider>
  );
}

// The part that scrolls. Give the slides their size in it with CSS: `flex: 0 0 100%` shows one, a third shows three.
export function CarouselViewport(props: DivProps) {
  const keyDown = action(function* (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    // Not from a field or a list in a slide, which have their own use for the arrows.
    if (
      event.defaultPrevented ||
      event.target !== event.currentTarget ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }
    const key = event.key;
    const backwards = !isVertical() && event.currentTarget.matches(":dir(rtl)");
    const page =
      key === "Home"
        ? 1
        : key === "End"
          ? c().pageCount
          : key === (isVertical() ? "ArrowDown" : backwards ? "ArrowLeft" : "ArrowRight")
            ? c().next
            : key === (isVertical() ? "ArrowUp" : backwards ? "ArrowRight" : "ArrowLeft")
              ? c().previous
              : undefined;
    if (page) {
      event.preventDefault();
      c().goTo(page);
    }
  });
  const c = useContext(carousel);
  const isVertical = createMemo(() => c().orientation === "vertical");
  const viewportId = createMemo(() => c().viewportId);
  const setViewport = createMemo(() => c().setViewport);
  const own = createMemo(() => ({
    id: viewportId(),
    tabIndex: 0,
    role: "group",
    "aria-label": "Slides",
    "data-bisque-carousel": "",
    style: {
      display: "flex",
      position: "relative",
      "flex-direction": isVertical() ? "column" : "row",
      "overflow-x": isVertical() ? "hidden" : "auto",
      "overflow-y": isVertical() ? "auto" : "hidden",
      "scroll-snap-type": isVertical() ? "y mandatory" : "x mandatory",
      "overscroll-behavior-x": isVertical() ? undefined : "contain",
    },
    ref: setViewport(),
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// One slide.
export function CarouselItem(props: DivProps) {
  const write = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    writeElement(next);
  });
  const c = useContext(carousel);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(write);
  const layout = createMemo(() => c().layout);
  const index = createMemo(() => layout().slides.findIndex((slide) => slide === element()));
  const page = createMemo(() => layout().pageOf[index()]);
  // A page of more slides snaps at the edge it is aligned to, or with all of it as its first slide's.
  const reach = createMemo(() => layout().reach[index()]);
  const isVertical = createMemo(() => c().orientation === "vertical");
  const isFirst = createMemo(() => index() < 1 || layout().pageOf[index() - 1] !== page());
  const isLast = createMemo(() => layout().pageOf[index() + 1] !== page());
  const align = createMemo(() => c().align);
  const isSnap = createMemo(() => (align() === "end" ? isLast() : isFirst()));
  const label = createMemo(() =>
    index() < 0 ? undefined : c().getSlideLabel(index(), layout().slides.length),
  );
  const isCurrent = createMemo(() => page() === c().page);
  const own = createMemo(() => ({
    role: "group",
    "aria-roledescription": "slide",
    "aria-label": label(),
    "data-bisque-slide": "",
    "data-current": isCurrent() ? "" : undefined,
    style: {
      "flex-shrink": "0",
      "scroll-snap-align": isSnap() ? align() : "none",
      "scroll-margin-block-end": reach() && isVertical() ? `${reach()}px` : undefined,
      "scroll-margin-inline-end": reach() && !isVertical() ? `${reach()}px` : undefined,
    },
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

function step(
  c: Accessor<CarouselContext>,
  page: Accessor<number | undefined>,
  label: string,
): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    if (page() !== undefined) {
      c().goTo(page()!);
    }
  });
  const viewportId = createMemo(() => c().viewportId);
  const isDisabled = createMemo(() => page() === undefined);
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-label": label,
    "aria-controls": viewportId(),
    "aria-disabled": isDisabled() ? "true" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    onClick: press,
  }));
}

export function CarouselPrevious(props: ButtonProps) {
  const c = useContext(carousel);
  const own = step(
    c,
    createMemo(() => c().previous),
    "Previous slide",
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export function CarouselNext(props: ButtonProps) {
  const c = useContext(carousel);
  const own = step(
    c,
    createMemo(() => c().next),
    "Next slide",
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

export type CarouselIndicatorProps = {
  // The page it goes to, from 1.
  page: number;
} & ButtonProps;

// Goes to a page, and shows whether it is the current one. Hidden when there is no such page, so there can be one for
// every slide however many fit.
export function CarouselIndicator(props: CarouselIndicatorProps) {
  const press = action(function* (): Generator<unknown, void, any> {
    c().goTo(page());
  });
  const c = useContext(carousel);
  const page = createMemo(() => latest(() => props.page));
  const isCurrent = createMemo(() => c().page === page());
  const isHidden = createMemo(() => page() > c().pageCount);
  const viewportId = createMemo(() => c().viewportId);
  const own = createMemo(() => ({
    type: "button",
    hidden: isHidden() ? true : undefined,
    "aria-label": `Page ${page()}`,
    "aria-controls": viewportId(),
    "aria-current": isCurrent() ? "true" : undefined,
    "data-current": isCurrent() ? "" : undefined,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["page"])));
  return <button {...merged()}>{props.children}</button>;
}

export type CarouselStatusProps = {
  // Writes the page and how many there are. Default: "2 / 5".
  format?: (page: number, pageCount: number) => string;
} & Omit<DivProps, "children">;

function pageText(page: number, pageCount: number): string {
  return `${page} / ${pageCount}`;
}

// Says which page is showing. Screen readers hear it change, but not while the carousel goes on its own.
export function CarouselStatus(props: CarouselStatusProps) {
  const c = useContext(carousel);
  const isPlaying = createMemo(() => c().playing);
  const format = createMemo(() => latest(() => props.format) ?? pageText);
  const text = createMemo(() => (c().pageCount === 0 ? "" : format()(c().page, c().pageCount)));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ "aria-live": isPlaying() ? "off" : "polite", "aria-atomic": "true" }, props, [
        "format",
      ]),
    ),
  );
  return <div {...merged()}>{text()}</div>;
}

// Starts and stops rotation. Its name says what a press does.
export function CarouselPlayToggle(props: ButtonProps) {
  const press = action(function* (): Generator<unknown, void, any> {
    c().setPlaying(!isPlaying());
  });
  const c = useContext(carousel);
  const isPlaying = createMemo(() => c().playing);
  const isPaused = createMemo(() => c().paused);
  const own = createMemo(() => ({
    type: "button",
    "aria-label": isPlaying() ? "Stop" : "Play",
    "data-playing": isPlaying() ? "" : undefined,
    "data-paused": isPlaying() && isPaused() ? "" : undefined,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const CarouselProvider = carousel;
