# Trace

What an assistant does, step by step, and how each step went.

Source after `bisque copy`: `<copy>/trace/trace.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { TraceRoot, TraceTrigger, TracePanel, TraceList, TraceStep, TraceStatus } from "./bisque/trace/trace.rx"

<TraceRoot status="running" openWhileRunning>
  <TraceTrigger>Looking for a quiet beach</TraceTrigger>
  <TracePanel>
    <TraceList>
      <TraceStep status="done">Read the tide tables <TraceStatus /></TraceStep>
      <TraceStep status="running">
        <TraceRoot>
          <TraceTrigger>Compare three beaches <TraceStatus /></TraceTrigger>
          <TracePanel>What was asked, and what came back</TracePanel>
        </TraceRoot>
      </TraceStep>
    </TraceList>
  </TracePanel>
</TraceRoot>
```

## TraceRoot

Renders `<details>`. Details with a line that opens them, a `<details>`. It goes anywhere: on its own, or in a TraceStep.

Props type: `TraceRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TraceStatusKind` |  | How far it is. In a TraceStep it is that step’s status, unless this is given. |
| `openWhileRunning` | `boolean` | `false` | It is open while its status is `running` or `waiting` and closes after that, until the person opens or closes it, or uses what is in it. |
| `open` | `boolean` |  | Whether it is open. Pass it with `onOpenChange` to control it. |
| `defaultOpen` | `boolean` | `false` | Whether it is open at first. Once this is given, `openWhileRunning` does nothing. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the person opens or closes it, and not when `openWhileRunning` does. |
| `disabled` | `boolean` | `false` | Whether it can’t be opened or closed. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when it is disabled. |
| `data-status` | Its status. |

## TraceTrigger

Renders `<summary>`. The `<summary>` that opens the details: what is done, in words. It is the first child of the root.

Props type: `SummaryProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the details are disabled. |
| `data-status` | The status of the details. |

## TracePanel

Renders `<div>`. The details. It is a Collapsible’s panel, and closes with a transition the same way.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-ending-style` | Present while it closes. |

| CSS variable | Meaning |
| --- | --- |
| `--collapsible-panel-height` | The height of its content: in px while it opens and closes, `auto` once it is open. |
| `--collapsible-panel-width` | The width of its content: in px while it opens and closes, `auto` once it is open. |

## TraceList

Renders `<div>`. Steps, in order: a `list`.

Props type: `DivProps`

## TraceStep

Renders `<div>`. One step, a `listitem`: a line of text, or a TraceRoot for one with details.

Props type: `TraceStepProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TraceStatusKind` | `"done"` | How far it is. |

| Data attribute | Meaning |
| --- | --- |
| `data-status` | Its status. |

## TraceStatus

Renders `<span>`. Says the status in words, for who can’t see an icon or a color. It goes in a TraceStep, or in the TraceTrigger of details that have a status.

Props type: `TraceStatusProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `getStatusLabel` | `(status: TraceStatusKind) => string` | `"Not started", "In progress", "Waiting for you", "Done", "Failed" and "Canceled"` | The words for each status, instead of `Not started`, `In progress`, `Waiting for you`, `Done`, `Failed` and `Canceled`. |

| Data attribute | Meaning |
| --- | --- |
| `data-status` | The status. |
