// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PopoverState } from "../internal/popover.tsx";
import { type DivProps, type AnchorProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type PreviewCardContext = PopoverState;
export declare const previewCard: import("solid-js").Context<Accessor<PopoverState>>;
export type PreviewCardRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: JSX.Element;
};
export declare function PreviewCardRoot(props: PreviewCardRootProps): JSX.Element;
export type PreviewCardTriggerProps = {
    delay?: number;
    closeDelay?: number;
} & AnchorProps;
export declare function previewCardTrigger(c: Accessor<PreviewCardContext>, props: Accessor<{
    delay?: number;
    closeDelay?: number;
}>): Accessor<PartProps>;
export declare function PreviewCardTrigger(props: PreviewCardTriggerProps): JSX.Element;
export type PreviewCardPopupProps = {
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    sideOffset?: number;
    alignOffset?: number;
} & DivProps;
export declare function previewCardPopup(c: Accessor<PreviewCardContext>, place: Accessor<PlacementProps>): Accessor<PartProps>;
export declare function PreviewCardPopup(props: PreviewCardPopupProps): JSX.Element;
export declare function previewCardArrow(c: Accessor<PreviewCardContext>): Accessor<PartProps>;
export declare function PreviewCardArrow(props: DivProps): JSX.Element;
