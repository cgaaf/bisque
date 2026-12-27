// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type RadioGroupProps } from "../radio/radio.tsx";
import { type SpanProps } from "../types.tsx";
export type RatingContext = {
    shown: number;
    hovering: boolean;
    parts: number;
    readOnly: boolean;
    deselectable: boolean;
    getLabel: (value: number) => string;
    hover: (value: number) => void;
};
export declare const rating: import("solid-js").Context<Accessor<RatingContext>>;
export type RatingRootProps = {
    value?: number | null;
    defaultValue?: number | null;
    onValueChange?: (value: number | null) => void;
    step?: number;
    deselectable?: boolean;
    previewOnHover?: boolean;
    getValueLabel?: (value: number) => string;
    readOnly?: boolean;
} & Omit<RadioGroupProps, "value" | "defaultValue" | "onValueChange" | "readOnly">;
export declare function RatingRoot(props: RatingRootProps): import("@solidjs/web").JSX.Element;
export type RatingItemProps = {
    value: number;
} & Omit<SpanProps, "value">;
export declare function RatingItem(props: RatingItemProps): import("@solidjs/web").JSX.Element;
