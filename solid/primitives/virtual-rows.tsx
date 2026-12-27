// Generated from src/primitives/virtual-rows.rx: change that.

// A long list that renders only the rows in view, for rows that are all the same height.
//
// Reach for `content-visibility: auto` first: it is one declaration, keeps every row in the document (so the
// browser's find works) and is enough for hundreds of rows. This is for thousands, where creating the rows is what
// takes the time and the memory. What it costs: find-in-page and select-all see only the rows in view, and browsers
// stop at an element height of some 17 to 33 million pixels, about 500,000 rows of 32px.
import { action, createMemo, createSignal, type Accessor } from "solid-js";
import {
  createViewport,
  createKeptRows,
  firstRow,
  endRow,
  renderedRows,
  scrollRowIntoView,
} from "../../src/internal/impl/primitives.ts";
import { createRef } from "../../src/internal/impl/props.ts";
import { type ListItem, type PartProps } from "../types.tsx";

export type VirtualRowsOptions = {
  // The height of every row, in pixels.
  rowHeight: number;
  // Rows rendered beyond each edge of the view. Default: 4.
  overscan?: number;
  // The place of a row to render wherever the list is scrolled to: the one that has focus (`focus.index`).
  keep?: number;
};

export type VirtualRow = {
  key: string;
  index: number;
  // The item, as it is in the list.
  item: any;
};

export type VirtualRows = {
  // The rows to render, in order. Loop over a keyed equation of them: `rows key key = virtual.rows`.
  rows: VirtualRow[];
  count: number;
  rowHeight: number;
  // Scrolls just far enough to show a row whole.
  scrollTo: (index: number) => void;
  // Spread on the element that scrolls. Give it a height and `overflow-y: auto`: without them every row is in view.
  scroller: PartProps;
  // Spread on the element inside it that holds the rows: it is as tall as all of them.
  content: PartProps;
};

export function createVirtualRows(
  items: Accessor<ListItem[]>,
  options: Accessor<VirtualRowsOptions>,
): Accessor<VirtualRows> {
  const scrollTo = action(function* (index: number): Generator<unknown, void, any> {
    scrollRowIntoView(element(), index, rowHeight());
  });
  const writeElement = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(next);
  });
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [top, height] = createViewport(element);
  const count = createMemo(() => items().length);
  const rowHeight = createMemo(() => options().rowHeight);
  const overscan = createMemo(() => options().overscan ?? 4);
  // Two numbers, so that scrolling within a row changes nothing below.
  const start = createMemo(() => firstRow(top(), height(), rowHeight(), count(), overscan()));
  const end = createMemo(() => endRow(top(), height(), rowHeight(), count(), overscan()));
  const keep = createMemo(() => options().keep);
  const current = createMemo(() =>
    renderedRows(start(), end(), keep(), count()).map((index) => ({
      key: items()[index].key,
      index: index,
      item: items()[index],
    })),
  );
  const rows = createKeptRows(current);
  const setElement = createRef(writeElement);
  // Named, so that each stays the same object while the list scrolls.
  const scroller = createMemo(() => ({ ref: setElement }));
  const content = createMemo(() => ({
    style: { position: "relative", height: `${count() * rowHeight()}px` },
  }));
  return createMemo<VirtualRows>(() => ({
    rows: rows(),
    count: count(),
    rowHeight: rowHeight(),
    scrollTo: scrollTo,
    scroller: scroller(),
    content: content(),
  }));
}

// Spread on a row: where it goes, and its place in the whole list, which assistive technology can't count.
export function virtualRow(virtual: Accessor<VirtualRows>, row: Accessor<VirtualRow>): Accessor<PartProps> {
  // Named, so that a scroll, which gives a new `virtual`, changes nothing for a row that stays.
  const rowHeight = createMemo(() => virtual().rowHeight);
  const count = createMemo(() => virtual().count);
  return createMemo<PartProps>(() => ({
    style: {
      position: "absolute",
      left: "0",
      right: "0",
      top: `${row().index * rowHeight()}px`,
      height: `${rowHeight()}px`,
      "box-sizing": "border-box",
    },
    "aria-posinset": row().index + 1,
    "aria-setsize": count(),
  }));
}
