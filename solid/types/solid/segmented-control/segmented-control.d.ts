// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type RadioGroupProps } from "../radio/radio.tsx";
import { type LabelProps, type SpanProps } from "../types.tsx";
export type SegmentedControlOrientation = "horizontal" | "vertical";
export type SegmentedControlRootProps = {
    orientation?: SegmentedControlOrientation;
    followHover?: boolean;
} & RadioGroupProps;
export type SegmentedControlContext = {
    anchor: string;
    hovered: string | undefined;
    hover: (value: string | undefined) => void;
};
export declare const segmentedControl: import("solid-js").Context<Accessor<SegmentedControlContext>>;
export declare function SegmentedControlRoot(props: SegmentedControlRootProps): import("@solidjs/web").JSX.Element;
export type SegmentedControlItemProps = {
    value: string;
    disabled?: boolean;
} & Omit<LabelProps, "value" | "disabled">;
export declare function SegmentedControlItem(props: SegmentedControlItemProps): import("@solidjs/web").JSX.Element;
export declare function SegmentedControlIndicator(props: SpanProps): import("@solidjs/web").JSX.Element;
