// Generated from src/segmented-control/segmented-control.rx: change that.

// A radio group drawn as one row of segments: each segment is a <label> around a native radio, so the keyboard, the
// form and the names are the browser's. Unlike RadioGroup it hides its radios, and it has an indicator.
//
// The indicator is placed by CSS anchor positioning alone: the marked segment carries the control's `anchor-name`,
// and the indicator's four sides are that anchor's. Nothing is measured. Chrome and Safari animate a transition of
// `inset` when the anchor moves to another segment; Firefox doesn't yet (bugzilla.mozilla.org/1924226) and moves
// the indicator at once.
import { action, createContext, createMemo, createSignal, omit, useContext, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergeProps, createId } from "../../src/internal/impl/props.ts";
import { RadioGroup, RadioRoot, type RadioGroupProps, radioGroup } from "../radio/radio.tsx";
import { type LabelProps, type SpanProps } from "../types.tsx";

export type SegmentedControlOrientation = "horizontal" | "vertical";

export type SegmentedControlRootProps = {
  // Which way the segments run, for styling and screen readers. The arrow keys of both axes move between them, as
  // between any radios. Default: horizontal.
  orientation?: SegmentedControlOrientation;
  // The indicator goes to the segment under the pointer, and back to the checked one when the pointer leaves.
  // Default: false.
  followHover?: boolean;
} & RadioGroupProps;

export type SegmentedControlContext = {
  // The `anchor-name` of the segment the indicator is on.
  anchor: string;
  hovered: string | undefined;
  hover: (value: string | undefined) => void;
};

export const segmentedControl = createContext<Accessor<SegmentedControlContext>>();

export function SegmentedControlRoot(props: SegmentedControlRootProps) {
  const hover = action(function* (value: string | undefined): Generator<unknown, void, any> {
    if (follows()) {
      setHovered(value);
    }
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    setHovered(undefined);
  });
  const [hovered, setHovered] = createSignal<string | undefined>(undefined);
  const id = createId("segment");
  const anchor = createMemo(() => `--${id}`);
  const follows = createMemo(() => latest(() => props.followHover) ?? false);
  const axis = createMemo(() => latest(() => props.orientation) ?? "horizontal");
  const rest = omit(props, "orientation", "followHover");
  const merged = createMemo(() =>
    mergeProps({ "aria-orientation": axis(), "data-orientation": axis(), onPointerLeave: leave }, rest),
  );
  return (
    <SegmentedControlProvider
      value={createMemo(() => ({ anchor: anchor(), hovered: hovered(), hover: hover }))}
    >
      <RadioGroup {...merged()}>{props.children}</RadioGroup>
    </SegmentedControlProvider>
  );
}

export type SegmentedControlItemProps = {
  value: string;
  // The arrow keys skip it and it can't be checked.
  disabled?: boolean;
} & Omit<LabelProps, "value" | "disabled">;

// One segment. The label is the styled element and its text names the radio inside it, which is transparent and
// takes no space, but keeps focus: draw the ring with `:has(:focus-visible)`. It is positioned, to paint over the
// indicator.
export function SegmentedControlItem(props: SegmentedControlItemProps) {
  const enter = action(function* (): Generator<unknown, void, any> {
    if (!isDisabled()) {
      c().hover(props.value);
    }
  });
  const c = useContext(segmentedControl);
  const g = useContext(radioGroup);
  const isChecked = createMemo(() => g().value === latest(() => props.value));
  const isDisabled = createMemo(() => g().disabled || (latest(() => props.disabled) ?? false));
  const target = createMemo(() => c().hovered ?? g().value);
  const isMarked = createMemo(() => target() === latest(() => props.value));
  const rest = omit(props, "value", "disabled", "children");
  const own = createMemo(() => ({
    "data-checked": isChecked() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    style: { position: "relative", "anchor-name": isMarked() ? c().anchor : undefined },
    onPointerEnter: enter,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return (
    <label {...merged()}>
      <RadioRoot
        value={props.value}
        disabled={props.disabled}
        style={{ position: "absolute", opacity: "0", "pointer-events": "none", margin: "0" }}
      />
      {props.children}
    </label>
  );
}

// What slides under the checked segment. Place it first in SegmentedControlRoot, under the segments, and give
// it a `transition` of `inset`. Hidden while nothing is checked.
export function SegmentedControlIndicator(props: SpanProps) {
  const c = useContext(segmentedControl);
  const g = useContext(radioGroup);
  const target = createMemo(() => c().hovered ?? g().value);
  const own = createMemo(() => ({
    "aria-hidden": "true",
    hidden: target() === undefined ? true : undefined,
    style: {
      position: "absolute",
      "pointer-events": "none",
      "position-anchor": c().anchor,
      inset: "anchor(top) anchor(right) anchor(bottom) anchor(left)",
    },
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <span {...merged()} />;
}

// A context is its own provider. These are names JSX takes for a component.
const SegmentedControlProvider = segmentedControl;
