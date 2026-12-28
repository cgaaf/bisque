// Generated from src/collapsible/collapsible.rx: change that.

// A disclosure on the native <details> element. The browser holds the open state, toggles it from the <summary>
// (click, Enter, Space), hides the content (`::details-content`) and opens it for find-in-page. This family adds a
// controlled `open`, `disabled`, the panel's measured size and the exit animation. Style it with `[open]`:
// `details[open] > .panel`, and `[data-ending-style]` on the panel while it animates out.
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
import { mergeProps, mergePropsExcept, createId, createRef } from "../../src/internal/impl/props.ts";
import { createDisclosure } from "../../src/internal/impl/disclosure.ts";
import { createKeptFocus } from "../internal/dom.ts";
import { type DetailsProps, type SummaryProps, type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type CollapsibleContext = {
  open: boolean;
  disabled: boolean;
  panelId: string;
  setOpen: (open: boolean) => void;
  setPanel: (element: HTMLElement) => void;
};

export const collapsible = createContext<Accessor<CollapsibleContext>>();

export type CollapsibleRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  // The trigger does nothing while disabled. Find-in-page still opens it: the browser's behaviour wins.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<DetailsProps, "children" | "open">;

export function CollapsibleRoot(props: CollapsibleRootProps) {
  // The app's handler is called in a change of its own (`onFlush`): one that writes what a loading question reads,
  // or that awaits, would otherwise hold this change, and the <details> the browser opened (find-in-page) would be
  // closed again to match the held state.
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next === isOpen()) {
      return;
    }
    setUncontrolled(next);
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const writeDetails = action(function* (element: HTMLDetailsElement): Generator<unknown, void, any> {
    setDetailsSignal(element);
  });
  const writePanel = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setPanelSignal(element);
  });
  const [uncontrolled, setUncontrolled] = createSignal<boolean>(untrack(() => props.defaultOpen ?? false));
  const [details, setDetailsSignal] = createSignal<HTMLDetailsElement | undefined>(undefined);
  const [panel, setPanelSignal] = createSignal<HTMLElement | undefined>(undefined);
  const isOpen = createMemo(() => props.open ?? uncontrolled());
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  // Rendered once, so an open disclosure doesn't animate in on mount; the driver keeps it in step after that.
  const initiallyOpen = createMemo(() => untrack(() => isOpen()));
  const panelId = createId("collapsible-panel");
  const setDetails = createRef(writeDetails);
  const setPanel = createRef(writePanel);
  createDisclosure(details, panel, isOpen, "collapsible-panel", setOpen);
  // Content that loads or fails inside the open panel replaces what had focus: focus stays in the panel.
  createKeptFocus(panel, isOpen);
  const own = createMemo(() => ({
    open: initiallyOpen() ? true : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    ref: setDetails,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["open", "defaultOpen", "onOpenChange", "disabled"])),
  );
  return (
    <CollapsibleProvider
      value={createMemo(() => ({
        open: isOpen(),
        disabled: isDisabled(),
        panelId: panelId,
        setOpen: setOpen,
        setPanel: setPanel,
      }))}
    >
      <details {...merged()}>{props.children}</details>
    </CollapsibleProvider>
  );
}

// Spread on a <summary> that is the first child of the root's <details>: the toggling, focusability and the
// expanded state come from that element, and it works on no other. A press asks the root instead of toggling, so a
// controlled `open` decides and the close can animate.
export function collapsibleTrigger(c: Accessor<CollapsibleContext>): Accessor<PartProps> {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
    if (c().disabled) {
      return;
    }
    c().setOpen(!c().open);
  });
  // Read through an equation of its own: the context is rebuilt on each open and close, and props built straight
  // from it would come out new but equal every time (`UNSTABLE_MEMO_OUTPUT`).
  const disabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() => ({
    "aria-disabled": disabled() ? "true" : undefined,
    tabindex: disabled() ? "-1" : undefined,
    "data-disabled": disabled() ? "" : undefined,
    onClick: press,
  }));
}

export function CollapsibleTrigger(props: SummaryProps) {
  const c = useContext(collapsible);
  const own = collapsibleTrigger(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <summary {...merged()}>{props.children}</summary>;
}

// The content after the summary. Its size is written to `--collapsible-panel-height` and
// `--collapsible-panel-width`: px while it opens and closes, `auto` once open. Animate `height` from 0 with both
// `details:not([open]) > .panel` and `@starting-style` (Chrome needs the second, Safari the first), and to 0
// under `[data-ending-style]`.
export function collapsiblePanel(c: Accessor<CollapsibleContext>): Accessor<PartProps> {
  // One equation per field, as in collapsibleTrigger.
  const panelId = createMemo(() => c().panelId);
  const setPanel = createMemo(() => c().setPanel);
  return createMemo<PartProps>(() => ({ id: panelId(), ref: setPanel() }));
}

export function CollapsiblePanel(props: DivProps) {
  const c = useContext(collapsible);
  const own = collapsiblePanel(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const CollapsibleProvider = collapsible;
