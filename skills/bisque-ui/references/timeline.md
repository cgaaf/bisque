# Timeline

Dated events in order, such as an activity feed, a changelog or the progress of an order.

Source after `bisque copy`: `<copy>/timeline/timeline.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { TimelineRoot, TimelineItem, TimelineTitle, TimelineTime, TimelineDescription } from "./bisque/timeline/timeline.rx"

<TimelineRoot aria-label="Activity">
  <TimelineItem status="complete">
    <TimelineTitle>Deployed to production</TimelineTitle>
    <TimelineTime datetime="2026-11-10T14:32">Today, 2:32 PM</TimelineTime>
    <TimelineDescription>Version 2.4.1 is live.</TimelineDescription>
  </TimelineItem>
</TimelineRoot>
```

## TimelineRoot

Renders `<div>`. The events: an element with the `list` role, or `feed`. Name it with `aria-label`.

Props type: `TimelineRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `feed` | `boolean` | `false` | Makes it a feed: the events are articles that take focus, know their place among the others, and are moved between with <kbd>Page Down</kbd> and <kbd>Page Up</kbd>. |
| `busy` | `boolean` | `false` | The feed is loading or changing events. Screen readers wait until it is done. |

| Data attribute | Meaning |
| --- | --- |
| `data-busy` | Present while `busy`. |

## TimelineItem

Renders `<div>`. One event: a list item, or an article named by its title in a feed.

Props type: `TimelineItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TimelineStatus` |  | Where the event stands in a process, such as an order. The current one has `aria-current="step"`. |

| Data attribute | Meaning |
| --- | --- |
| `data-complete` | Present when the status is `complete`. |
| `data-current` | Present when the status is `current`. |
| `data-upcoming` | Present when the status is `upcoming`. |

## TimelineTitle

Renders `<div>`. Names the event.

Props type: `DivProps`

## TimelineTime

Renders `<time>`. When it happened. Pass `datetime` when the text isn't itself a date a machine can read, such as "Yesterday".

Props type: `TimeProps`

## TimelineDescription

Renders `<div>`. More about the event, read after its title and time in a feed.

Props type: `DivProps`
