// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PartProps } from "../types.tsx";
export type SeparatorOrientation = "horizontal" | "vertical";
export type HrProps = import("../../src/internal/impl/types.ts").ElementProps<"hr">;
export type SeparatorProps = {
    orientation?: SeparatorOrientation;
} & HrProps;
export declare function separator(orientation: Accessor<SeparatorOrientation>): Accessor<PartProps>;
export declare function Separator(props: SeparatorProps): import("@solidjs/web").JSX.Element;
