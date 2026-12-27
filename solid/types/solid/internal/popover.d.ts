// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type PartProps, type Placement, type PlacementProps } from "../types.tsx";
export type PopoverState = {
    open: boolean;
    mounted: () => boolean;
    popupId: string;
    trigger: HTMLElement | undefined;
    popup: HTMLElement | undefined;
    placement: Placement | undefined;
    setOpen: (open: boolean) => void;
    setTrigger: (element: HTMLElement) => void;
    setPopup: (element: HTMLElement) => void;
};
export declare function createPopoverState(controlled: Accessor<boolean | undefined>, initial: boolean, onOpenChange: Accessor<(((open: boolean) => void) | undefined)>): Accessor<PopoverState>;
export declare function popoverTriggerProps(p: Accessor<PopoverState>): Accessor<PartProps>;
type DefaultSide = () => "top" | "bottom" | "left" | "right";
export declare function popoverPopupProps(p: Accessor<PopoverState>, mode: "auto" | "manual", place: Accessor<PlacementProps>, side: DefaultSide, align: "start" | "center" | "end"): Accessor<PartProps>;
export declare function popoverArrowProps(p: Accessor<PopoverState>): Accessor<PartProps>;
export {};
