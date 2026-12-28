// Generated from src/rating/rating.rx: change that.

// A score picked from a row of stars. It is a RadioGroup, whose state, form, Field and keyboard it keeps: every
// score is a native radio, laid transparent over the star (or the half of it) that it picks. The library adds the
// number, how much of each star the score covers, the preview under a pointer, and clearing the score.
import {
  For,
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
import { latest } from "../watch.ts";
import { mergeProps, createId } from "../../src/internal/impl/props.ts";
import { asScore, scoresPerStar, scoresOf, fillOf } from "../../src/internal/impl/rating.ts";
import { RadioGroup, type RadioGroupProps, RadioRoot, radioGroup } from "../radio/radio.tsx";
import { field } from "../field/context.tsx";
import { type SpanProps } from "../types.tsx";

export type RatingContext = {
  // The score the stars show: the one under the pointer, else the value, else 0.
  shown: number;
  hovering: boolean;
  // How many scores a star has: 1, or 2 for halves.
  parts: number;
  readOnly: boolean;
  deselectable: boolean;
  getLabel: (value: number) => string;
  hover: (value: number) => void;
};

export const rating = createContext<Accessor<RatingContext>>();

export type RatingRootProps = {
  // The score. `null` is none.
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  // The smallest difference between two scores: 0.5 splits every star in two. Default: 1.
  step?: number;
  // A press on the checked score, or Space on it, clears it. Default: false.
  deselectable?: boolean;
  // The stars show the score under the pointer. Default: true.
  previewOnHover?: boolean;
  // Names the radio of each score, and the whole rating when it is read-only. Default: "1 star", "2.5 stars".
  getValueLabel?: (value: number) => string;
  // Shows the score as one image, with any fraction. There are no radios, so it submits nothing.
  readOnly?: boolean;
} & Omit<RadioGroupProps, "value" | "defaultValue" | "onValueChange" | "readOnly">;

// RadioGroup keeps the score as a string, and "" is no score: no radio has that value.
function asText(score: number | null): string {
  return score === null ? "" : `${score}`;
}

function defaultLabel(score: number): string {
  return score === 1 ? "1 star" : `${score} stars`;
}

export function RatingRoot(props: RatingRootProps) {
  const change = action(function* (value: string): Generator<unknown, void, any> {
    const next = asScore(value);
    setPicked(next);
    // Cleared, the stars show it at once, although the pointer is still on one.
    if (next === null) {
      setHovered(undefined);
    }
    if (props.onValueChange) {
      const report = props.onValueChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const hover = action(function* (value: number): Generator<unknown, void, any> {
    if (previews() && !isReadOnly()) {
      setHovered(value);
    }
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    setHovered(undefined);
  });
  const f = useContext(field);
  const ownId = createId("rating");
  // What RadioGroup reported last: it keeps an uncontrolled score.
  const [picked, setPicked] = createSignal<number | null>(untrack(() => props.defaultValue ?? null));
  const [hovered, setHovered] = createSignal<number | undefined>(undefined);
  const given = createMemo(() => latest(() => props.value));
  const score = createMemo(() => (given() === undefined ? picked() : given()!));
  const isReadOnly = createMemo(() => latest(() => props.readOnly) ?? false);
  const previews = createMemo(() => latest(() => props.previewOnHover) ?? true);
  const clears = createMemo(() => latest(() => props.deselectable) ?? false);
  const parts = createMemo(() => scoresPerStar(latest(() => props.step) ?? 1));
  const getLabel = createMemo(() => latest(() => props.getValueLabel) ?? defaultLabel);
  const value = createMemo(() => props.value);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "step",
    "deselectable",
    "previewOnHover",
    "getValueLabel",
    "readOnly",
    "required",
  );
  const own = createMemo(() => ({
    value: given() === undefined ? undefined : asText(given()!),
    defaultValue: asText(untrack(() => props.defaultValue ?? null)),
    onValueChange: change,
    required: isReadOnly() ? undefined : props.required,
    "data-readonly": isReadOnly() ? "" : undefined,
    onPointerLeave: leave,
  }));
  // Read-only, the score is part of the name: after the label it is given, or the field's. An element that names
  // itself in `aria-labelledby` adds its `aria-label`.
  const id = createMemo(() => latest(() => props.id) ?? ownId);
  const givenLabel = createMemo(() => latest(() => props["aria-label"]));
  const labelledBy = createMemo(() => latest(() => props["aria-labelledby"]) ?? f()?.labelId);
  const text = createMemo(() => (isReadOnly() ? getLabel()(score() ?? 0) : ""));
  const image = createMemo(() =>
    isReadOnly()
      ? {
          id: id(),
          role: "img",
          "aria-label": givenLabel() === undefined ? text() : `${givenLabel()}: ${text()}`,
          "aria-labelledby": labelledBy() === undefined ? undefined : `${labelledBy()} ${id()}`,
        }
      : {},
  );
  const merged = createMemo(() => mergeProps(mergeProps(own(), rest), image()));
  return (
    <RatingProvider
      value={createMemo(() => ({
        shown: hovered() ?? score() ?? 0,
        hovering: hovered() !== undefined,
        parts: parts(),
        readOnly: isReadOnly(),
        deselectable: clears(),
        getLabel: getLabel(),
        hover: hover,
      }))}
    >
      <RadioGroup {...merged()}>{props.children}</RadioGroup>
    </RatingProvider>
  );
}

export type RatingItemProps = {
  // Which star this is, from 1.
  value: number;
} & Omit<SpanProps, "value">;

// One star: put its icon inside. The radios that pick its scores lie over the icon, so draw the focus ring with
// `:has(:focus-visible)`.
export function RatingItem(props: RatingItemProps) {
  const c = useContext(rating);
  const star = createMemo(() => latest(() => props.value));
  const fill = createMemo(() => fillOf(star(), c().shown));
  const isReadOnly = createMemo(() => c().readOnly);
  const parts = createMemo(() => c().parts);
  const scores = createMemo(() => (isReadOnly() ? [] : scoresOf(star(), parts())));
  const rest = omit(props, "value", "children");
  const own = createMemo(() => ({
    "data-filled": fill() === 1 ? "" : undefined,
    "data-partial": fill() > 0 && fill() < 1 ? "" : undefined,
    "data-highlighted": c().hovering && fill() > 0 ? "" : undefined,
    style: { position: "relative", "--rating-fill": `${fill()}` },
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return (
    <span {...merged()}>
      {props.children}
      <For each={scores()}>{(score) => <RatingScore score={score} star={star()} />}</For>
    </span>
  );
}

function RatingScore(props: { score: number; star: number }) {
  const enter = action(function* (event: PointerEvent): Generator<unknown, void, any> {
    if (event.pointerType !== "touch" && !g().disabled) {
      c().hover(props.score);
    }
  });
  // The browser never unchecks a radio. A press on the checked one is still a click, but Space on it isn't in
  // Chrome and Safari.
  const click = action(function* (): Generator<unknown, void, any> {
    if (c().deselectable && g().value === text()) {
      g().select("");
    }
  });
  const keyUp = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.key === " " && c().deselectable && g().value === text()) {
      event.preventDefault();
      g().select("");
    }
  });
  const c = useContext(rating);
  const g = useContext(radioGroup);
  const text = createMemo(() => `${props.score}`);
  return (
    <RadioRoot
      value={text()}
      aria-label={c().getLabel(props.score)}
      onPointerEnter={enter}
      onClick={click}
      onKeyUp={keyUp}
      style={{
        position: "absolute",
        "inset-block": "0",
        "inset-inline-start": `${(props.score - props.star + 1) * 100 - 100 / c().parts}%`,
        width: `${100 / c().parts}%`,
        height: "100%",
        margin: "0",
        opacity: "0",
        cursor: "inherit",
      }}
    />
  );
}

// A context is its own provider. These are names JSX takes for a component.
const RatingProvider = rating;
