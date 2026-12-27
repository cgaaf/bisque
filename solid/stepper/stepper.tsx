// Generated from src/stepper/stepper.rx: change that.

// A task split into steps: an ordered list of buttons, a panel for the current one, and Back and Next.
//
// The list is one Tab stop with the arrow keys between its steps (HTML has nothing to lean
// on: ARIA defines `aria-current="step"` and nothing else for this). There is no part for the marker or the line
// between steps: a CSS counter numbers the steps and the item's `::after` draws the line. Steps that only show
// progress and can't be pressed need no component at all (docs, Recipes, Steps).
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, withoutHandlers, createId, createRef } from "../../src/internal/impl/props.ts";
import { createRovingFocus } from "../internal/dom.ts";
import { createSteps } from "../../src/internal/impl/stepper.ts";
import {
  type DivProps,
  type ButtonProps,
  type SpanProps,
  type ListItemProps,
  type ParagraphProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type StepperOrientation = "horizontal" | "vertical";

export type StepStatus = "complete" | "current" | "upcoming";

export type StepEntry = import("../../src/internal/impl/stepper.ts").StepEntry;

export type StepperContext = {
  // The current step: the `value` prop, else the chosen or default one, else the first.
  value: string | undefined;
  // In the order they have on the page.
  steps: StepEntry[];
  orientation: StepperOrientation;
  linear: boolean;
  // What Next and Previous go to: the nearest step on that side that isn't disabled.
  next: string | undefined;
  previous: string | undefined;
  rootId: string;
  select: (value: string) => void;
  setList: (element: HTMLElement) => void;
};

export const stepper = createContext<Accessor<StepperContext>>();

export type StepperRootProps = {
  value?: string;
  // Without one the first step is current.
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  // Whether steps are taken in order: any step already passed can be chosen, and forward only the next one, or one
  // past steps that are `completed` or disabled. Default: true.
  linear?: boolean;
  // Default: horizontal (Left/Right move between the steps); vertical uses Up/Down.
  orientation?: StepperOrientation;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

function partId(rootId: string, part: string, value: string): string {
  return `${rootId}-${part}-${value}`;
}

// Whether a person may choose the step at `index`.
function inReach(steps: StepEntry[], current: number, index: number, linear: boolean): boolean {
  return (
    index >= 0 &&
    steps[index].state !== "disabled" &&
    (!linear || index <= current || steps.slice(current + 1, index).every((between) => between.state !== ""))
  );
}

export function StepperRoot(props: StepperRootProps) {
  // The app's handler runs in a change of its own (see Tabs).
  const select = action(function* (value: string): Generator<unknown, void, any> {
    const target = steps().findIndex((step) => step.value === value);
    if (value === current() || !inReach(steps(), index(), target, isLinear())) {
      return;
    }
    setUncontrolled(value);
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(value);
      });
    }
  });
  const setList = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeList(element);
  });
  const [uncontrolled, setUncontrolled] = createSignal<string | undefined>(untrack(() => props.defaultValue));
  const [list, writeList] = createSignal<HTMLElement | undefined>(undefined);
  const steps = createSteps(list);
  const rootId = createId("stepper");
  const axis = createMemo(() => props.orientation ?? "horizontal");
  const isLinear = createMemo(() => props.linear ?? true);
  const chosen = createMemo(() => props.value ?? uncontrolled());
  const current = createMemo(() => chosen() ?? (steps().length > 0 ? steps()[0].value : undefined));
  const index = createMemo(() => steps().findIndex((step) => step.value === current()));
  const next = createMemo(
    () =>
      steps()
        .slice(index() + 1)
        .find((step) => step.state !== "disabled")?.value,
  );
  const previous = createMemo(
    () =>
      steps()
        .slice(0, index() < 0 ? 0 : index())
        .findLast((step) => step.state !== "disabled")?.value,
  );
  const value = createMemo(() => props.value);
  const rest = omit(props, "value", "defaultValue", "onValueChange", "linear", "orientation", "children");
  const merged = createMemo(() => mergeProps({ role: "group", "data-orientation": axis() }, rest));
  return (
    <StepperProvider
      value={createMemo(() => ({
        value: current(),
        steps: steps(),
        orientation: axis(),
        linear: isLinear(),
        next: next(),
        previous: previous(),
        rootId: rootId,
        select: select,
        setList: setList,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </StepperProvider>
  );
}

export type StepperListProps = {
  // Whether the arrow keys wrap around at the ends. Default: true.
  loopFocus?: boolean;
} & import("../../src/internal/impl/types.ts").ElementProps<"ol">;

export function StepperList(props: StepperListProps) {
  const writeElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(el);
    c().setList(el);
  });
  const rest = omit(props, "loopFocus", "children");
  const c = useContext(stepper);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const axis = createMemo(() => c().orientation);
  createRovingFocus(
    element,
    createMemo(() => ({
      orientation: axis(),
      loop: props.loopFocus === undefined ? true : props.loopFocus,
      tabStop: true,
    })),
  );
  const setElement = createRef(writeElement);
  const merged = createMemo(() => mergeProps({ "data-orientation": axis(), ref: setElement }, rest));
  return <ol {...merged()}>{props.children}</ol>;
}

export type StepperItemContext = {
  value: string;
  status: StepStatus;
  // Whether it can't be chosen now: disabled, or out of reach in a linear stepper.
  disabled: boolean;
  titleId: string | undefined;
  descriptionId: string | undefined;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
};

export const stepperItem = createContext<Accessor<StepperItemContext>>();

export type StepperItemProps = {
  value: string;
  // Next and Previous skip it, and it can't be chosen.
  disabled?: boolean;
  // Done, although it comes after the current step: a linear stepper lets people go past it. The steps before the
  // current one are done without it.
  completed?: boolean;
  children?: JSX.Element;
} & Omit<ListItemProps, "value" | "children">;

export function StepperItem(props: StepperItemProps) {
  const setTitleId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeTitleId(id);
  });
  const setDescriptionId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeDescriptionId(id);
  });
  const c = useContext(stepper);
  const [titleId, writeTitleId] = createSignal<string | undefined>(undefined);
  const [descriptionId, writeDescriptionId] = createSignal<string | undefined>(undefined);
  const name = createMemo(() => props.value);
  const isDisabled = createMemo(() => props.disabled ?? false);
  const isCompleted = createMemo(() => props.completed ?? false);
  const index = createMemo(() => c().steps.findIndex((step) => step.value === name()));
  const currentIndex = createMemo(() => c().steps.findIndex((step) => step.value === c().value));
  const status = createMemo<StepStatus>(() =>
    c().value === name() ? "current" : isCompleted() || index() < currentIndex() ? "complete" : "upcoming",
  );
  const isOut = createMemo(() => !inReach(c().steps, currentIndex(), index(), c().linear));
  const rest = omit(props, "value", "disabled", "completed", "children");
  const own = createMemo(() => ({
    "data-bisque-step": isDisabled() ? "disabled" : isCompleted() ? "completed" : "",
    "data-value": name(),
    "data-complete": status() === "complete" ? "" : undefined,
    "data-current": status() === "current" ? "" : undefined,
    "data-upcoming": status() === "upcoming" ? "" : undefined,
    "data-disabled": isOut() ? "" : undefined,
    "data-orientation": c().orientation,
  }));
  const merged = createMemo(() => mergeProps(own(), rest));
  return (
    <StepperItemProvider
      value={createMemo(() => ({
        value: name(),
        status: status(),
        disabled: isOut(),
        titleId: titleId(),
        descriptionId: descriptionId(),
        setTitleId: setTitleId,
        setDescriptionId: setDescriptionId,
      }))}
    >
      <li {...merged()}>{props.children}</li>
    </StepperItemProvider>
  );
}

// The step's button. One out of reach keeps its place among the arrow keys, so people still hear what is ahead.
export function stepperTrigger(
  c: Accessor<StepperContext>,
  s: Accessor<StepperItemContext>,
): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    c().select(s().value);
  });
  return createMemo<PartProps>(() => ({
    type: "button",
    id: partId(c().rootId, "step", s().value),
    "aria-current": s().status === "current" ? "step" : undefined,
    "aria-disabled": s().disabled ? "true" : undefined,
    "aria-labelledby": s().titleId,
    "aria-describedby": s().descriptionId,
    "aria-controls": s().status === "current" ? partId(c().rootId, "panel", s().value) : undefined,
    "data-bisque-item": "",
    "data-focusable": "",
    "data-bisque-current": s().status === "current" ? "" : undefined,
    onClick: press,
  }));
}

export function StepperTrigger(props: ButtonProps) {
  const rest = omit(props, "children");
  const c = useContext(stepper);
  const s = useContext(stepperItem);
  const own = stepperTrigger(c, s);
  const merged = createMemo(() => mergeProps(own(), withoutHandlers(rest, s().disabled)));
  return <button {...merged()}>{props.children}</button>;
}

// Names the step's button, inside it or beside it.
export function StepperTitle(props: SpanProps) {
  const rest = omit(props, "children");
  const s = useContext(stepperItem);
  const id = createId("step-title");
  const setTitleId = createMemo(() => s().setTitleId);
  const merged = createMemo(() => mergeProps({ id: id }, rest));
  watch(
    () => [],
    () => {
      setTitleId()(id);
      return () => {
        setTitleId()(undefined);
      };
    },
  );
  return <span {...merged()}>{props.children}</span>;
}

export function StepperDescription(props: SpanProps) {
  const rest = omit(props, "children");
  const s = useContext(stepperItem);
  const id = createId("step-description");
  const setDescriptionId = createMemo(() => s().setDescriptionId);
  const merged = createMemo(() => mergeProps({ id: id }, rest));
  watch(
    () => [],
    () => {
      setDescriptionId()(id);
      return () => {
        setDescriptionId()(undefined);
      };
    },
  );
  return <span {...merged()}>{props.children}</span>;
}

export type StepperPanelProps = {
  value: string;
  // Keep the panel in the page, hidden, while its step isn't current, so what was typed in it stays. Default: false.
  keepMounted?: boolean;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// Shown while its step is current. Its content isn't built before that.
export function StepperPanel(props: StepperPanelProps) {
  const c = useContext(stepper);
  const value = createMemo(() => props.value);
  const rest = omit(props, "value", "keepMounted");
  const isCurrent = createMemo(() => c().value === value());
  const own = createMemo(() => ({
    id: partId(c().rootId, "panel", value()),
    role: "group",
    "aria-labelledby": partId(c().rootId, "step", value()),
    hidden: isCurrent() ? undefined : true,
    "data-orientation": c().orientation,
  }));
  const merged = createMemo(() => mergeProps(own(), rest));
  return (
    <Show when={isCurrent() || (props.keepMounted === undefined ? false : props.keepMounted)}>
      <div {...merged()}>{props.children}</div>
    </Show>
  );
}

// Previous and Next stay focusable with nowhere to go: disabling a button that has focus drops focus to the page.
function moveButton(c: Accessor<StepperContext>, forward: boolean): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    const target = forward ? c().next : c().previous;
    if (target !== undefined) {
      c().select(target);
    }
  });
  const isOut = createMemo(() => (forward ? c().next : c().previous) === undefined);
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-disabled": isOut() ? "true" : undefined,
    "data-disabled": isOut() ? "" : undefined,
    onClick: press,
  }));
}

export function stepperPrevious(c: Accessor<StepperContext>): Accessor<PartProps> {
  const own = moveButton(c, false);
  return own;
}

export function stepperNext(c: Accessor<StepperContext>): Accessor<PartProps> {
  const own = moveButton(c, true);
  return own;
}

export function StepperPrevious(props: ButtonProps) {
  const rest = omit(props, "children");
  const c = useContext(stepper);
  const own = stepperPrevious(c);
  const merged = createMemo(() => mergeProps(own(), rest));
  return <button {...merged()}>{props.children}</button>;
}

// To hold people on a step until it is right, call `preventDefaultBehavior(event)` in its `onClick`.
export function StepperNext(props: ButtonProps) {
  const rest = omit(props, "children");
  const c = useContext(stepper);
  const own = stepperNext(c);
  const merged = createMemo(() => mergeProps(own(), rest));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const StepperProvider = stepper;
const StepperItemProvider = stepperItem;
