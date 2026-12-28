// Generated from src/separator/separator.rx: change that.

// A separator is an <hr>, which has the separator role and is horizontal by default; `aria-orientation` is written
// only when it is vertical. Style it with `hr`, and a vertical one with `[aria-orientation="vertical"]`.
import { createMemo, type Accessor } from "solid-js";
import { latest } from "../watch.ts";
import { mergePropsExcept } from "../../src/internal/impl/props.ts";
import { type PartProps } from "../types.tsx";

export type SeparatorOrientation = "horizontal" | "vertical";

// No alias for <hr> in src/types.rx yet.
export type HrProps = import("../../src/internal/impl/types.ts").ElementProps<"hr">;

export type SeparatorProps = {
  orientation?: SeparatorOrientation;
} & HrProps;

// What a separator is on an element that doesn't have the role itself (a <div> in a toolbar): the role, and both
// orientations spelled out. Separator's own <hr> needs none of it.
export function separator(orientation: Accessor<SeparatorOrientation>): Accessor<PartProps> {
  return createMemo<PartProps>(() => ({
    role: "separator",
    "aria-orientation": orientation(),
    "data-orientation": orientation(),
  }));
}

export function Separator(props: SeparatorProps) {
  const own = createMemo(() => ({
    "aria-orientation":
      latest(() => (props.orientation === undefined ? "horizontal" : props.orientation)) === "vertical"
        ? "vertical"
        : undefined,
  }));
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["orientation"])));
  return <hr {...merged()} />;
}
