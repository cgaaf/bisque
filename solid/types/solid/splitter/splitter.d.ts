// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type SplitterOrientation = "horizontal" | "vertical";
export type SplitterChangeReason = "drag" | "keyboard" | "reset";
export type SplitterChangeDetails = {
    reason: SplitterChangeReason;
};
export type SplitterPanelSpec = import("../../src/internal/impl/splitter.ts").SplitterPanelSpec;
export type SplitterItems = import("../../src/internal/impl/splitter.ts").SplitterItems;
export type SplitterContext = {
    orientation: SplitterOrientation;
    disabled: boolean;
    draggingHandle: string;
    items: SplitterItems;
    layout: number[];
    idPrefix: string;
    keyboardStep: number;
    change: (next: number[], reason: SplitterChangeReason) => void;
    toggle: (index: number) => void;
    reset: () => void;
    setRoot: (element: HTMLElement) => void;
};
export declare const splitter: import("solid-js").Context<Accessor<SplitterContext>>;
export type SplitterRootProps = {
    orientation?: SplitterOrientation;
    sizes?: number[];
    defaultSizes?: number[];
    onSizesChange?: (sizes: number[], details: SplitterChangeDetails) => void;
    onSizesCommitted?: (sizes: number[], details: SplitterChangeDetails) => void;
    keyboardStep?: number;
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function SplitterRoot(props: SplitterRootProps): JSX.Element;
export declare function splitterRoot(c: Accessor<SplitterContext>): Accessor<PartProps>;
export type SplitterPanelProps = {
    id: string;
    defaultSize?: number;
    minSize?: number;
    maxSize?: number;
    collapsible?: boolean;
    collapsedSize?: number;
    onCollapse?: () => void;
    onExpand?: () => void;
    children?: JSX.Element;
} & Omit<DivProps, "children" | "id">;
export declare function splitterPanel(c: Accessor<SplitterContext>, id: Accessor<string>, defaultSize: Accessor<number | undefined>, minSize: Accessor<number>, maxSize: Accessor<number>, collapsible: Accessor<boolean>, collapsedSize: Accessor<number>): Accessor<PartProps>;
export declare function SplitterPanel(props: SplitterPanelProps): JSX.Element;
export type SplitterHandleProps = {
    disabled?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function splitterHandle(c: Accessor<SplitterContext>, handle: Accessor<string>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function SplitterHandle(props: SplitterHandleProps): JSX.Element;
