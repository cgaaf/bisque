// Generated from src/trace/trace.rx: change that.

// What an assistant, or anything that takes a while, does: steps that each have a status, and details that are open while
// they are worked on. It makes a chain of thought, a tool call, a queue, reasoning or a plan, whichever its steps are. The
// details are a Collapsible, so a native <details>. Its parts take `props.children` as they are: what is in them reads its
// context.
import {
  Show,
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
import { mergeProps, mergePropsExcept, createSafeProps, guardProps } from "../../src/internal/impl/props.ts";
import {
  CollapsibleRoot,
  type CollapsibleRootProps,
  CollapsibleTrigger,
  CollapsiblePanel,
} from "../collapsible/collapsible.tsx";
import { type DivProps, type SpanProps, type SummaryProps } from "../types.tsx";

// `waiting` is for a person, such as an approval. `canceled` didn't happen because someone or something decided so: it was
// refused, stopped or skipped.
export type TraceStatusKind = "pending" | "running" | "waiting" | "done" | "failed" | "canceled";

// The status of the step, or of the details, that a part is in. The panel of the details has none, for the steps in it.
export const traceStep = createContext<Accessor<TraceStatusKind | undefined>>(() => undefined);

export type TraceContext = {
  // It is used by the person: what they opened, or have something selected in, isn't closed for them.
  keepOpen: () => void;
};

export const trace = createContext<Accessor<TraceContext>>();

export type TraceRootProps = {
  // How far it is. Inside a TraceStep it is that step's status, unless this is given.
  status?: TraceStatusKind;
  // It is open while its status is `running` or `waiting` and closes after that, until the person opens or closes it, or
  // uses what is in it. Default: false.
  openWhileRunning?: boolean;
} & CollapsibleRootProps;

// Details with a line that opens them: a TraceTrigger and a TracePanel.
export function TraceRoot(props: TraceRootProps) {
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    setChosen(next);
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const keepOpen = action(function* (): Generator<unknown, void, any> {
    setChosen(chosen() ?? true);
  });
  const step = useContext(traceStep);
  // The status is often read from an answer that can fail: a failure is the app's to show, in its `errored` region.
  const safe: TraceRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["status", "open", "openWhileRunning", "disabled"],
    ["status", "disabled"],
  );
  // What the person chose. Before that it follows the status.
  const [chosen, setChosen] = createSignal<boolean | undefined>(untrack(() => props.defaultOpen));
  const status = createMemo(() => latest(() => safe.status) ?? step());
  const isOpen = createMemo(
    () =>
      safe.open ??
      chosen() ??
      (safe.openWhileRunning === true && (status() === "running" || status() === "waiting")),
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept({ "data-status": status() }, safe, [
        "status",
        "openWhileRunning",
        "open",
        "defaultOpen",
        "onOpenChange",
      ]),
    ),
  );
  return (
    <TraceProvider value={createMemo(() => ({ keepOpen: keepOpen }))}>
      <TraceStepProvider value={status}>
        <CollapsibleRoot {...merged()} open={isOpen()} onOpenChange={setOpen}>
          {props.children}
        </CollapsibleRoot>
      </TraceStepProvider>
    </TraceProvider>
  );
}

// The line that opens the details: what is done, in words.
export function TraceTrigger(props: SummaryProps) {
  const status = useContext(traceStep);
  const merged = createMemo(() => latest(() => mergeProps({ "data-status": status() }, props)));
  return <CollapsibleTrigger {...merged()}>{props.children}</CollapsibleTrigger>;
}

// The details.
export function TracePanel(props: DivProps) {
  const c = useContext(trace);
  const keepOpen = createMemo(() => c().keepOpen);
  // A press that ends as one: a finger that scrolls past isn't using it.
  const own = createMemo(() => ({ onClick: keepOpen(), onFocusIn: keepOpen() }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <TraceStepProvider value={() => undefined}>
      <CollapsiblePanel {...merged()}>{props.children}</CollapsiblePanel>
    </TraceStepProvider>
  );
}

// Steps, in order. Its role is written out, because Safari doesn't announce a list without markers as one.
export function TraceList(props: DivProps) {
  const merged = createMemo(() => latest(() => mergeProps({ role: "list" }, props)));
  return <div {...merged()}>{props.children}</div>;
}

export type TraceStepProps = {
  // Default: "done".
  status?: TraceStatusKind;
} & DivProps;

// One step: a line of text, or a TraceRoot for one with details.
export function TraceStep(props: TraceStepProps) {
  const status = createMemo(() => latest(() => props.status) ?? "done");
  const merged = createMemo(() =>
    latest(() => mergePropsExcept({ role: "listitem", "data-status": status() }, props, ["status"])),
  );
  return (
    <TraceStepProvider value={status}>
      <div {...merged()}>{props.children}</div>
    </TraceStepProvider>
  );
}

export type TraceStatusProps = {
  // The words for each status. Default: "Not started", "In progress", "Waiting for you", "Done", "Failed" and "Canceled".
  getStatusLabel?: (status: TraceStatusKind) => string;
} & Omit<SpanProps, "children">;

function defaultLabel(status: TraceStatusKind): string {
  return status === "pending"
    ? "Not started"
    : status === "running"
      ? "In progress"
      : status === "waiting"
        ? "Waiting for you"
        : status === "failed"
          ? "Failed"
          : status === "canceled"
            ? "Canceled"
            : "Done";
}

// Says the status in words, for who can't see an icon or a color. It goes in a TraceStep, or in the TraceTrigger of details
// that have a status.
export function TraceStatus(props: TraceStatusProps) {
  const step = useContext(traceStep);
  const getLabel = createMemo(() => latest(() => props.getStatusLabel) ?? defaultLabel);
  const merged = createMemo(() =>
    latest(() => mergePropsExcept({ "data-status": step() }, props, ["getStatusLabel"])),
  );
  return (
    <Show when={step() !== undefined}>
      <span {...merged()}>{getLabel()(step()!)}</span>
    </Show>
  );
}

// A context is its own provider. These are names JSX takes for a component.
const TraceStepProvider = traceStep;
const TraceProvider = trace;
