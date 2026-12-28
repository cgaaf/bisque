// Generated from src/table-of-contents/table-of-contents.rx: change that.

// Table of Contents: an "On this page" list of links to a document's sections that marks the one being read
// (scroll spy). Base UI has no such component; the parts follow Ark UI's and Melt UI's table of contents, and the
// ARIA is a `<nav>` landmark of ordinary links with `aria-current="location"` (WAI-ARIA 1.2: "the current
// location within an environment or context") on the link to the section in view.
//
// The platform does most of it: a fragment link scrolls to its heading and updates the URL without script,
// `scroll-margin-top` keeps the heading clear of a sticky header, `scroll-behavior: smooth` animates the jump,
// `:target` styles the heading, and `:has()` styles the list items around the active link. In a `container`,
// the root scrolls the container itself, because a fragment link would scroll the page around it too. What no engine does
// for every case is know which section is in view (`:target-current` / `scroll-target-group` are Chrome only);
// that is `createTableOfContents` in ../internal/impl/table-of-contents.ts. There is no List or Item part: they
// would be a `<ul>` and an `<li>` with nothing to add, and nesting is just a list inside an item.
import { Show, action, createContext, createMemo, createSignal, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, mergePropsExcept, createRef } from "../../src/internal/impl/props.ts";
import {
  targetId,
  createTableOfContents,
  createActiveLinkRect,
} from "../../src/internal/impl/table-of-contents.ts";
import { type NavProps, type AnchorProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

// The active link's box inside the root, in px (see TableOfContentsIndicator).
export type TableOfContentsRect = { top: number; left: number; width: number; height: number };

export type TableOfContentsContext = {
  // The id of the section being read: the `activeId` prop, else the one the scroll position names.
  activeId: string | undefined;
  rect: TableOfContentsRect | undefined;
};

export const tableOfContents = createContext<Accessor<TableOfContentsContext>>();

export type TableOfContentsRootProps = {
  // The active section's id. Pass it with `onActiveChange` to control which link is marked.
  activeId?: string;
  onActiveChange?: (id: string | undefined) => void;
  // How far below the top of the scroll container a heading counts as reached, in px: a sticky header's height.
  offset?: number;
  // The element that scrolls the sections. Default: the viewport. A link to a section inside it scrolls only this
  // element, not the page around it, and updates the URL with the history API (`:target` doesn't follow).
  container?: HTMLElement;
  children?: JSX.Element;
} & Omit<NavProps, "children">;

// The sections followed are the targets of the fragment links inside the root (`href="#id"`), read from the DOM,
// so a list rendered from content that arrives later needs nothing more.
export function TableOfContentsRoot(props: TableOfContentsRootProps) {
  const writeNav = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setNavSignal(element);
  });
  // Called from a scroll frame or the click itself, never inside a change of the component's own.
  const report = action(function* (id: string | undefined): Generator<unknown, void, any> {
    if (props.onActiveChange) {
      const notify = props.onActiveChange;
      notify(id);
    }
  });
  const [nav, setNavSignal] = createSignal<HTMLElement | undefined>(undefined);
  const setNav = createRef(writeNav);
  const spied = createTableOfContents(
    nav,
    createMemo(() => props.container),
    createMemo(() => props.offset ?? 0),
    report,
  );
  const current = createMemo(() => props.activeId ?? spied());
  const rect = createActiveLinkRect(nav, current);
  const own = createMemo(() => ({ ref: setNav }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["activeId", "onActiveChange", "offset", "container"])),
  );
  return (
    <TableOfContentsProvider value={createMemo(() => ({ activeId: current(), rect: rect() }))}>
      <nav {...merged()}>{props.children}</nav>
    </TableOfContentsProvider>
  );
}

// A link to one section, `href="#id"`. Clicking it (or Enter) makes it active at once, before and while the page
// scrolls; that is handled by the root, so any `<a href="#id">` inside the root behaves the same, and this
// function only marks the active one.
export function tableOfContentsLink(
  c: Accessor<TableOfContentsContext>,
  href: Accessor<string | undefined>,
): Accessor<PartProps> {
  const isActive = createMemo(() => c().activeId !== undefined && targetId(href()) === c().activeId);
  return createMemo<PartProps>(() => ({
    "aria-current": isActive() ? "location" : undefined,
    "data-active": isActive() ? "" : undefined,
  }));
}

export type TableOfContentsLinkProps = {
  // The section's fragment, `#` and its id: `"#install"`.
  href?: string;
} & Omit<AnchorProps, "href">;

export function TableOfContentsLink(props: TableOfContentsLinkProps) {
  const c = useContext(tableOfContents);
  const own = tableOfContentsLink(
    c,
    createMemo(() => latest(() => props.href)),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <a {...merged()}>{props.children}</a>;
}

// Follows the active link. Its position and size are CSS variables relative to the root (give the root
// `position: relative`): `--active-link-top`, `--active-link-left`, `--active-link-width`, `--active-link-height`.
// Hidden until the active link has a size. Place it inside the root.
export function tableOfContentsIndicator(c: Accessor<TableOfContentsContext>): Accessor<PartProps> {
  const r = createMemo(() => c().rect);
  return createMemo<PartProps>(() => ({
    "aria-hidden": "true",
    hidden: r() === undefined || r()!.width === 0 || r()!.height === 0 ? true : undefined,
    style:
      r() === undefined
        ? undefined
        : {
            "--active-link-top": `${r()!.top}px`,
            "--active-link-left": `${r()!.left}px`,
            "--active-link-width": `${r()!.width}px`,
            "--active-link-height": `${r()!.height}px`,
          },
  }));
}

export function TableOfContentsIndicator(props: SpanProps) {
  const c = useContext(tableOfContents);
  const own = tableOfContentsIndicator(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show when={c().activeId !== undefined}>
      <span {...merged()}>{props.children}</span>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TableOfContentsProvider = tableOfContents;
