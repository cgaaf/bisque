// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldsetProps, type LegendProps } from "../types.tsx";
export type FieldsetContext = {
    disabled: boolean;
};
export declare const fieldset: import("solid-js").Context<Accessor<FieldsetContext | undefined>>;
export type FieldsetRootProps = {
    disabled?: boolean;
} & FieldsetProps;
export declare function FieldsetRoot(props: FieldsetRootProps): import("@solidjs/web").JSX.Element;
export declare function FieldsetLegend(props: LegendProps): import("@solidjs/web").JSX.Element;
