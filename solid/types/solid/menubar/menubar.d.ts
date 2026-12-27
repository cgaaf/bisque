// Generated from src: change that.

import { type DivProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type MenubarRootProps = {
    orientation?: "horizontal" | "vertical";
    loopFocus?: boolean;
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function MenubarRoot(props: MenubarRootProps): JSX.Element;
