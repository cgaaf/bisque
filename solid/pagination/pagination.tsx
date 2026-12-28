// Generated from src/pagination/pagination.rx: change that.

// Pagination: previous and next, numbered pages and ellipses, in a <nav>. Base UI has none; the parts follow Ark
// UI, Kobalte and Bits UI, and the ARIA is the platform's: a `<nav>` landmark with a label, ordinary buttons or
// links, and `aria-current="page"` on the current page.
//
// There is no roving focus. Pagination is a set of ordinary Tab stops: the WAI-ARIA Authoring Practices have no
// composite pattern for it, and each page is a separate control. The only logic is which pages and ellipses to
// show (`paginate` in ../internal/impl/pagination.ts, in TypeScript because `.rx` has no `Math` and no loops),
// and the current page.
//
// The root works out the entries; the app renders them, from a component inside the root:
// `for item in (use pagination).items { … }`. The list is a keyed equation, so a page's button is kept while it
// stays in the list and keeps focus when it is pressed. Each interactive part's props function takes an `href`
// for link-based pagination (pages rendered by the server, or a router): spread it on an `<a>`. A link doesn't
// change the page when pressed; following it does, and the app passes `page` read from the URL it lands on.
// Writing the page during the click would be too early: the browser follows a link after its click handlers
// run, and Chromium and WebKit then read the `href` as it stands, which the new page has already changed (or,
// on Next's last step, removed).
//
// No List part: a `<ul>` around the items carries no behaviour, so the app writes its own.
import {
  action,
  createContext,
  createMemo,
  createProjection,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import { paginate } from "../../src/internal/impl/pagination.ts";
import { type ButtonProps, type NavProps, type SpanProps, type PartProps } from "../types.tsx";
import { button, gateButtonHandlers } from "../button/button.tsx";
import type { JSX } from "@solidjs/web";

export type PaginationEntry = import("../../src/internal/impl/pagination.ts").PaginationEntry;

export type PaginationContext = {
  // The current page, from 1, clamped to the pages there are.
  page: number;
  // The number of pages; 0 when there is nothing to page through.
  pageCount: number;
  // What to render, in order: pages and ellipses, each with a stable `key`.
  items: PaginationEntry[];
  // Moves to a page (clamped), telling `onPageChange`.
  setPage: (page: number) => void;
};

export const pagination = createContext<Accessor<PaginationContext>>();

export type PaginationRootProps = {
  // The current page, from 1.
  page?: number;
  // Default: 1.
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  // The number of items being paged through, with `pageSize`. Ignored when `pageCount` is given.
  count?: number;
  // Default: 10.
  pageSize?: number;
  // The number of pages, when it is known directly.
  pageCount?: number;
  // Pages shown on each side of the current one. Default: 1.
  siblingCount?: number;
  // Pages always shown at the start and at the end. Default: 1.
  boundaryCount?: number;
  children?: JSX.Element;
} & Omit<NavProps, "children">;

export function PaginationRoot(props: PaginationRootProps) {
  const setPage = action(function* (page: number): Generator<unknown, void, any> {
    const next = page < 1 ? 1 : page > total() ? total() : page;
    if (next < 1 || next === current()) {
      return;
    }
    setUncontrolled(next);
    // In a change of its own: an `onPageChange` that fetches the page would otherwise hold the control with it.
    if (props.onPageChange) {
      const report = props.onPageChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal<number>(untrack(() => props.defaultPage ?? 1));
  // `page` is often read from an answer that can fail (`page={data.page}`): a failure is the app's to show.
  const safe: PaginationRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["page"],
    ["page"],
  );
  const givenPage = createMemo(() => latest(() => safe.page));
  const wanted = createMemo(() => givenPage() ?? uncontrolled());
  const result = createMemo(() =>
    paginate({
      count: latest(() => props.count),
      pageSize: latest(() => props.pageSize),
      pageCount: latest(() => props.pageCount),
      page: wanted(),
      siblingCount: latest(() => props.siblingCount),
      boundaryCount: latest(() => props.boundaryCount),
    }),
  );
  const current = createMemo(() => result().page);
  const total = createMemo(() => result().pageCount);
  // Keyed, so a page's row (and the button the app renders in it) is kept across a change of page.
  const itemsNow = createMemo(() => result().items);
  const items = createProjection(() => itemsNow(), [], { key: "key" });
  const page = createMemo(() => safe.page);
  const own = createMemo(() => ({ "aria-label": "Pagination" }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "page",
        "defaultPage",
        "onPageChange",
        "count",
        "pageSize",
        "pageCount",
        "siblingCount",
        "boundaryCount",
      ]),
    ),
  );
  return (
    <PaginationProvider
      value={createMemo(() => ({ page: current(), pageCount: total(), items: items, setPage: setPage }))}
    >
      <nav {...merged()}>{safe.children}</nav>
    </PaginationProvider>
  );
}

export type PaginationItemOptions = {
  // The page this item goes to.
  value: number;
  // Where the page is, for a link: spread the props on an `<a>`. Without it they are for a `<button>`. A link
  // doesn't change the page itself: pass the root a `page` read from the URL.
  href?: string;
};

// A page. The current one has `aria-current="page"` and `data-current`. It is labelled "Page N" for assistive
// technology; pass your own `aria-label` to translate it.
export function paginationItem(
  c: Accessor<PaginationContext>,
  o: Accessor<PaginationItemOptions>,
): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    if (!isLink()) {
      c().setPage(o().value);
    }
  });
  const isCurrent = createMemo(() => c().page === o().value);
  const isLink = createMemo(() => o().href !== undefined);
  return createMemo<PartProps>(() => ({
    type: isLink() ? undefined : "button",
    href: o().href,
    "aria-label": `Page ${o().value}`,
    "aria-current": isCurrent() ? "page" : undefined,
    "data-current": isCurrent() ? "" : undefined,
    onClick: press,
  }));
}

export type PaginationItemProps = {
  value: number;
} & Omit<ButtonProps, "value">;

export function PaginationItem(props: PaginationItemProps) {
  const c = useContext(pagination);
  const own = paginationItem(
    c,
    createMemo(() => ({ value: latest(() => props.value) })),
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["value"])));
  return <button {...merged()}>{props.children}</button>;
}

// Hidden from assistive technology: the page numbers either side already say pages are skipped.
export function paginationEllipsis(): PartProps {
  return { "aria-hidden": "true" };
}

export type PaginationEllipsisProps = SpanProps;

export function PaginationEllipsis(props: PaginationEllipsisProps) {
  const own = createMemo(() => paginationEllipsis());
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <span {...merged()}>{props.children}</span>;
}

export type PaginationStepOptions = {
  // Where the previous or next page is, for a link: spread the props on an `<a>`. Without it they are for a
  // `<button>`. A link doesn't change the page itself: pass the root a `page` read from the URL.
  href?: string;
};

// Previous and next share this. At the end it moves away from, the step is disabled: a button gets `disabled`; a
// link loses its `href` (so nothing can follow it, a middle click included) and keeps `role="link"` with
// `aria-disabled`.
function paginationStep(
  c: Accessor<PaginationContext>,
  o: Accessor<PaginationStepOptions>,
  delta: Accessor<number>,
): Accessor<PartProps> {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    if (isDisabled()) {
      event.preventDefault();
      return;
    }
    if (!isLink()) {
      c().setPage(target());
    }
  });
  const target = createMemo(() => c().page + delta());
  const isDisabled = createMemo(() => target() < 1 || target() > c().pageCount);
  const isLink = createMemo(() => o().href !== undefined);
  const asButton = button(createMemo(() => ({ disabled: isDisabled() })));
  const link = createMemo(() => ({
    href: isDisabled() ? undefined : o().href,
    role: isDisabled() ? "link" : undefined,
    "aria-disabled": isDisabled() ? "true" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const own = createMemo(() => (isLink() ? link() : asButton()));
  return createMemo<PartProps>(() => mergeProps(own(), { onClick: press }));
}

// Goes to the previous page; disabled on the first. Drop the consumer's handlers while disabled with
// `gateButtonHandlers(rest, disabled)` from ../button/button.rx, as the components below do.
export function paginationPrevious(
  c: Accessor<PaginationContext>,
  o: Accessor<PaginationStepOptions>,
): Accessor<PartProps> {
  const step = paginationStep(
    c,
    o,
    createMemo(() => -1),
  );
  return step;
}

// Goes to the next page; disabled on the last.
export function paginationNext(
  c: Accessor<PaginationContext>,
  o: Accessor<PaginationStepOptions>,
): Accessor<PartProps> {
  const step = paginationStep(c, o, () => 1);
  return step;
}

export type PaginationStepProps = ButtonProps;

export function PaginationPrevious(props: PaginationStepProps) {
  const rest = omit(props, "children");
  const c = useContext(pagination);
  const own = paginationPrevious(
    c,
    createMemo(() => ({})),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => c().page <= 1),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}

export function PaginationNext(props: PaginationStepProps) {
  const rest = omit(props, "children");
  const c = useContext(pagination);
  const own = paginationNext(
    c,
    createMemo(() => ({})),
  );
  const external = gateButtonHandlers(
    () => rest,
    createMemo(() => c().page >= c().pageCount),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), external())));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const PaginationProvider = pagination;
