// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type DivProps, type TimeProps } from "../types.tsx";
export type TimelineStatus = "complete" | "current" | "upcoming";
export type TimelineContext = {
    feed: boolean;
};
export declare const timeline: import("solid-js").Context<Accessor<TimelineContext>>;
export type TimelineRootProps = {
    feed?: boolean;
    busy?: boolean;
} & DivProps;
export declare function TimelineRoot(props: TimelineRootProps): import("@solidjs/web").JSX.Element;
export type TimelineItemContext = {
    id: string;
};
export declare const timelineItem: import("solid-js").Context<Accessor<TimelineItemContext>>;
export type TimelineItemProps = {
    status?: TimelineStatus;
} & DivProps;
export declare function TimelineItem(props: TimelineItemProps): import("@solidjs/web").JSX.Element;
export declare function TimelineTitle(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function TimelineTime(props: TimeProps): import("@solidjs/web").JSX.Element;
export declare function TimelineDescription(props: DivProps): import("@solidjs/web").JSX.Element;
