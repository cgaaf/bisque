// Generated from src/accordion/accordion.rx: change that.

// A set of disclosures, each item a native <details>. The browser holds each item's open state, toggles it from
// its <summary> (click, Enter, Space), hides closed content (`::details-content`) and opens it for find-in-page.
// This family adds the value (which items are open, controlled or not), `disabled`, arrow-key movement between
// triggers, the panels' measured size and their exit animation. Style items with `[open]` and panels with
// `[data-ending-style]`.
//
// When only one item may be open, the root closes the others, not the browser: items don't share a `name`. The
// browser closes a <details> of the same name the moment another opens, before its exit animation can run, so the
// item snapped shut and everything below it jumped. Find-in-page still works: the item it opens reports the open,
// and the one that was open animates out.
//
// There is no Header part. Base UI wraps its trigger button in a heading; here the trigger is the <summary>, which
// must be the first child of its <details>, so nothing can wrap it. A summary may contain a heading instead:
// `<AccordionTrigger><h3>Shipping</h3></AccordionTrigger>`.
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
import { createDisclosure, focusAdjacentTrigger } from "../../src/internal/impl/disclosure.ts";
import { createKeptFocus } from "../internal/dom.ts";
import { createFields, createKeyTest } from "../../src/internal/impl/shared.ts";
import { type DivProps, type DetailsProps, type SummaryProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type AccordionOrientation = "vertical" | "horizontal";

export type AccordionContext = {
  // The values of the open items.
  value: string[];
  // Whether an item is open. An item asks this rather than searching `value`, so that a change runs
  // a few of them and not all.
  isOpen: (item: string) => boolean;
  disabled: boolean;
  orientation: AccordionOrientation;
  loopFocus: boolean;
  setItemOpen: (item: string, open: boolean) => void;
};

export const accordion = createContext<Accessor<AccordionContext>>();

export type AccordionRootProps = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  // Whether several items can be open at once. Default: false.
  multiple?: boolean;
  disabled?: boolean;
  // Which arrow keys move between triggers: Up/Down when vertical, Left/Right when horizontal. Default: vertical.
  orientation?: AccordionOrientation;
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

export function AccordionRoot(props: AccordionRootProps) {
  const setItemOpen = action(function* (item: string, open: boolean): Generator<unknown, void, any> {
    if (isOpen(item) === open) {
      return;
    }
    const others = current().filter((v) => v !== item);
    const next = open ? ((props.multiple ?? false) ? [...others, item] : [item]) : others;
    setUncontrolled(next);
    // In a change of its own (`onFlush`): a handler that writes what a loading question reads, or that awaits, would
    // otherwise hold this change, and the items (and the <details> the browser opened) with it.
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const initial = createMemo(() => untrack(() => [...(props.defaultValue ?? [])]));
  // Held as it is given, not seeded with a list: a list would be a store, which is read item by item.
  const [uncontrolled, setUncontrolled] = createSignal<string[] | undefined>(undefined);
  const current = createMemo(() => props.value ?? uncontrolled() ?? initial());
  const isOpen = createKeyTest(current);
  const isDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  const axis = createMemo(() => latest(() => props.orientation) ?? "vertical");
  const shared = createFields(
    createMemo(() => ({
      value: current(),
      isOpen: isOpen,
      disabled: isDisabled(),
      orientation: axis(),
      loopFocus: latest(() => props.loopFocus) ?? true,
      setItemOpen: setItemOpen,
    })),
  );
  const own = createMemo(() => ({
    "data-bisque-accordion": "",
    "data-orientation": axis(),
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), props, [
        "value",
        "defaultValue",
        "onValueChange",
        "multiple",
        "disabled",
        "orientation",
        "loopFocus",
      ]),
    ),
  );
  return (
    <AccordionProvider value={shared}>
      <div {...merged()}>{props.children}</div>
    </AccordionProvider>
  );
}

export type AccordionItemContext = {
  value: string;
  open: boolean;
  disabled: boolean;
  triggerId: string;
  panelId: string;
  setOpen: (open: boolean) => void;
  setPanel: (element: HTMLElement) => void;
};

export const accordionItem = createContext<Accessor<AccordionItemContext>>();

export type AccordionItemProps = {
  // Identifies the item in the root's `value`. Default: a generated id.
  value?: string;
  // Its trigger does nothing while disabled. Find-in-page still opens it: the browser's behaviour wins.
  disabled?: boolean;
  // Called before the root's `onValueChange` when the item is opened or closed.
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
} & Omit<DetailsProps, "children" | "open" | "name">;

// The disabled and orientation attributes every part of an item carries.
//
// The parts read each field of the item's context through an equation of its own. That context is one object,
// rebuilt whenever any field changes (each open and close): a props object built straight from it would be
// rebuilt each time with the same content, and everything spread from it would run again
// (`UNSTABLE_MEMO_OUTPUT`). An equation of one field stops the change when that field didn't.
function itemState(
  root: Accessor<AccordionContext>,
  item: Accessor<AccordionItemContext>,
): Accessor<PartProps> {
  const disabled = createMemo(() => item().disabled);
  const orientation = createMemo(() => root().orientation);
  return createMemo<PartProps>(() => ({
    "data-disabled": disabled() ? "" : undefined,
    "data-orientation": orientation(),
  }));
}

export function AccordionItem(props: AccordionItemProps) {
  const setOpen = action(function* (next: boolean): Generator<unknown, void, any> {
    if (next === isOpen()) {
      return;
    }
    // In a change of its own, as the root's `onValueChange` is, and before it.
    if (props.onOpenChange) {
      const report = props.onOpenChange;
      onFlush(() => {
        report(next);
      });
    }
    root().setItemOpen(itemValue(), next);
  });
  const writeDetails = action(function* (element: HTMLDetailsElement): Generator<unknown, void, any> {
    setDetailsSignal(element);
  });
  const writePanel = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setPanelSignal(element);
  });
  const root = useContext(accordion);
  const [details, setDetailsSignal] = createSignal<HTMLDetailsElement | undefined>(undefined);
  const [panel, setPanelSignal] = createSignal<HTMLElement | undefined>(undefined);
  const fallbackValue = createId("accordion-item");
  const triggerId = createId("accordion-trigger");
  const panelId = createId("accordion-panel");
  const itemValue = createMemo(() => latest(() => props.value) ?? fallbackValue);
  const isOpen = createMemo(() => root().isOpen(itemValue()));
  const isDisabled = createMemo(() => (latest(() => props.disabled) ?? false) || root().disabled);
  // Rendered once, so an open item doesn't animate in on mount; the driver keeps it in step after that.
  const initiallyOpen = createMemo(() => untrack(() => isOpen()));
  const setDetails = createRef(writeDetails);
  const setPanel = createRef(writePanel);
  createDisclosure(details, panel, isOpen, "accordion-panel", setOpen);
  // Content that loads or fails inside the open panel replaces what had focus: focus stays in the panel.
  createKeptFocus(panel, isOpen);
  const self = createMemo(() => ({
    value: itemValue(),
    open: isOpen(),
    disabled: isDisabled(),
    triggerId: triggerId,
    panelId: panelId,
    setOpen: setOpen,
    setPanel: setPanel,
  }));
  const state = itemState(root, self);
  const own = createMemo(() => ({ ...state(), open: initiallyOpen() ? true : undefined, ref: setDetails }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["value", "disabled", "onOpenChange"])),
  );
  return (
    <AccordionItemProvider value={self}>
      <details {...merged()}>{props.children}</details>
    </AccordionItemProvider>
  );
}

// Spread on a <summary> that is the first child of the item's <details>: the toggling, focusability and the
// expanded state come from that element, and it works on no other. A press asks the root instead of toggling, so
// a controlled `value` decides and the close can animate. The arrow keys, Home and End move between triggers.
export function accordionTrigger(
  root: Accessor<AccordionContext>,
  item: Accessor<AccordionItemContext>,
): Accessor<PartProps> {
  const press = action(function* (event: MouseEvent): Generator<unknown, void, any> {
    event.preventDefault();
    if (item().disabled) {
      return;
    }
    item().setOpen(!item().open);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    focusAdjacentTrigger(event, root().orientation, root().loopFocus);
  });
  const state = itemState(root, item);
  // One equation per field, as in itemState.
  const triggerId = createMemo(() => item().triggerId);
  const disabled = createMemo(() => item().disabled);
  return createMemo<PartProps>(() => ({
    ...state(),
    id: triggerId(),
    "aria-disabled": disabled() ? "true" : undefined,
    tabindex: disabled() ? "-1" : undefined,
    "data-bisque-accordion-trigger": "",
    onClick: press,
    onKeyDown: keyDown,
  }));
}

export function AccordionTrigger(props: SummaryProps) {
  const root = useContext(accordion);
  const item = useContext(accordionItem);
  const own = accordionTrigger(root, item);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <summary {...merged()}>{props.children}</summary>;
}

// A region labelled by its trigger. Its size is written to `--accordion-panel-height` and
// `--accordion-panel-width`: px while it opens and closes, `auto` once open. Animate `height` from 0 with both
// `details:not([open]) > .panel` and `@starting-style` (Chrome needs the second, Safari the first), and to 0
// under `[data-ending-style]`.
export function accordionPanel(
  root: Accessor<AccordionContext>,
  item: Accessor<AccordionItemContext>,
): Accessor<PartProps> {
  const state = itemState(root, item);
  // One equation per field, as in itemState.
  const panelId = createMemo(() => item().panelId);
  const triggerId = createMemo(() => item().triggerId);
  const setPanel = createMemo(() => item().setPanel);
  return createMemo<PartProps>(() => ({
    ...state(),
    id: panelId(),
    role: "region",
    "aria-labelledby": triggerId(),
    ref: setPanel(),
  }));
}

export function AccordionPanel(props: DivProps) {
  const root = useContext(accordion);
  const item = useContext(accordionItem);
  const own = accordionPanel(root, item);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const AccordionProvider = accordion;
const AccordionItemProvider = accordionItem;
