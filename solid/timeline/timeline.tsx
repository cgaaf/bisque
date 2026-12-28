// Generated from src/timeline/timeline.rx: change that.

// Dated events in order. A timeline is a list, and the browser has everything a list needs: this family adds the
// status of an event and, for one that loads more as people scroll, the feed pattern of the ARIA guide. The marker
// and the line between events are CSS (`::before` and `::after` of an item).
import { action, createContext, createMemo, createSignal, omit, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createId, createRef } from "../../src/internal/impl/props.ts";
import { createFeed } from "../../src/internal/impl/timeline.ts";
import { type DivProps, type TimeProps } from "../types.tsx";

export type TimelineStatus = "complete" | "current" | "upcoming";

export type TimelineContext = { feed: boolean };

export const timeline = createContext<Accessor<TimelineContext>>();

export type TimelineRootProps = {
  // The events are a feed that loads more as people scroll, and not a plain list. Default: false.
  feed?: boolean;
  // The feed is loading or changing events: screen readers wait until it is done.
  busy?: boolean;
} & DivProps;

// The roles are written out, because Safari doesn't announce an <ol> whose `list-style` is none as a list.
export function TimelineRoot(props: TimelineRootProps) {
  const writeElement = action(function* (next: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(next);
  });
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const isFeed = createMemo(() => latest(() => props.feed) ?? false);
  const isBusy = createMemo(() => latest(() => props.busy) ?? false);
  const feedElement = createMemo(() => (isFeed() ? element() : undefined));
  createFeed(feedElement);
  const setElement = createRef(writeElement);
  const rest = omit(props, "feed", "busy");
  const own = createMemo(() => ({
    role: isFeed() ? "feed" : "list",
    "aria-busy": isBusy() ? "true" : undefined,
    "data-busy": isBusy() ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return (
    <TimelineProvider value={createMemo(() => ({ feed: isFeed() }))}>
      <div {...merged()}>{props.children}</div>
    </TimelineProvider>
  );
}

export type TimelineItemContext = { id: string };

export const timelineItem = createContext<Accessor<TimelineItemContext>>();

export type TimelineItemProps = {
  // Where the event stands in a process, such as an order.
  status?: TimelineStatus;
} & DivProps;

export function TimelineItem(props: TimelineItemProps) {
  const c = useContext(timeline);
  const id = createId("timeline");
  const status = createMemo(() => props.status);
  const rest = omit(props, "status");
  // An article of a feed takes focus, so it needs a name.
  const article = createMemo(() =>
    c().feed
      ? {
          role: "article",
          tabindex: "0",
          "aria-labelledby": `${id}-title`,
          "aria-describedby": `${id}-time ${id}-description`,
          "data-bisque-article": "",
        }
      : { role: "listitem" },
  );
  const own = createMemo(() =>
    mergeProps(article(), {
      "aria-current": status() === "current" ? "step" : undefined,
      "data-complete": status() === "complete" ? "" : undefined,
      "data-current": status() === "current" ? "" : undefined,
      "data-upcoming": status() === "upcoming" ? "" : undefined,
    }),
  );
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return (
    <TimelineItemProvider value={createMemo(() => ({ id: id }))}>
      <div {...merged()}>{props.children}</div>
    </TimelineItemProvider>
  );
}

// Names the event.
export function TimelineTitle(props: DivProps) {
  const rest = omit(props, "children");
  const c = useContext(timelineItem);
  const merged = createMemo(() => latest(() => mergeProps({ id: `${c().id}-title` }, rest)));
  return <div {...merged()}>{props.children}</div>;
}

// When it happened: a <time>. Pass `datetime` for a text that isn't itself a date.
export function TimelineTime(props: TimeProps) {
  const rest = omit(props, "children");
  const c = useContext(timelineItem);
  const merged = createMemo(() => latest(() => mergeProps({ id: `${c().id}-time` }, rest)));
  return <time {...merged()}>{props.children}</time>;
}

export function TimelineDescription(props: DivProps) {
  const rest = omit(props, "children");
  const c = useContext(timelineItem);
  const merged = createMemo(() => latest(() => mergeProps({ id: `${c().id}-description` }, rest)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const TimelineProvider = timeline;
const TimelineItemProvider = timelineItem;
