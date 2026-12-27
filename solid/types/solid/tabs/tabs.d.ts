// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type ButtonProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivationDirection = "left" | "right" | "up" | "down" | "none";
export type TabsRect = {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
};
export type TabsEntry = {
    value: string;
    disabled: boolean;
};
export type TabsContext = {
    value: string | undefined;
    orientation: TabsOrientation;
    direction: TabsActivationDirection;
    rect: TabsRect | undefined;
    tabStop: string | undefined;
    rootId: string;
    list: HTMLElement | undefined;
    select: (value: string) => void;
    setList: (element: HTMLElement) => void;
    upsertTab: (value: string, disabled: boolean) => void;
    removeTab: (value: string) => void;
};
export declare const tabs: import("solid-js").Context<Accessor<TabsContext>>;
export type TabsRootProps = {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    orientation?: TabsOrientation;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function TabsRoot(props: TabsRootProps): JSX.Element;
export type TabsListContext = {
    activateOnFocus: boolean;
};
export declare const tabsListOptions: import("solid-js").Context<Accessor<TabsListContext>>;
export type TabsListProps = {
    activateOnFocus?: boolean;
    loopFocus?: boolean;
    children?: JSX.Element;
} & Omit<DivProps, "children">;
export declare function tabsList(c: Accessor<TabsContext>): Accessor<PartProps>;
export declare function TabsList(props: TabsListProps): JSX.Element;
export type TabsTabProps = {
    value: string;
    disabled?: boolean;
} & Omit<ButtonProps, "value" | "disabled">;
export declare function tabsTab(c: Accessor<TabsContext>, l: Accessor<TabsListContext>, value: Accessor<string>, disabled: Accessor<boolean>): Accessor<PartProps>;
export declare function TabsTab(props: TabsTabProps): JSX.Element;
export type TabsPanelProps = {
    value: string;
    keepMounted?: boolean;
} & DivProps;
export declare function TabsPanel(props: TabsPanelProps): JSX.Element;
export declare function tabsIndicator(c: Accessor<TabsContext>): Accessor<PartProps>;
export declare function TabsIndicator(props: SpanProps): JSX.Element;
