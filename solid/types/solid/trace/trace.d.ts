// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type CollapsibleRootProps } from "../collapsible/collapsible.tsx";
import { type DivProps, type SpanProps, type SummaryProps } from "../types.tsx";
export type TraceStatusKind = "pending" | "running" | "waiting" | "done" | "failed" | "canceled";
export declare const traceStep: import("solid-js").Context<Accessor<TraceStatusKind | undefined>>;
export type TraceContext = {
    keepOpen: () => void;
};
export declare const trace: import("solid-js").Context<Accessor<TraceContext>>;
export type TraceRootProps = {
    status?: TraceStatusKind;
    openWhileRunning?: boolean;
} & CollapsibleRootProps;
export declare function TraceRoot(props: TraceRootProps): import("@solidjs/web").JSX.Element;
export declare function TraceTrigger(props: SummaryProps): import("@solidjs/web").JSX.Element;
export declare function TracePanel(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function TraceList(props: DivProps): import("@solidjs/web").JSX.Element;
export type TraceStepProps = {
    status?: TraceStatusKind;
} & DivProps;
export declare function TraceStep(props: TraceStepProps): import("@solidjs/web").JSX.Element;
export type TraceStatusProps = {
    getStatusLabel?: (status: TraceStatusKind) => string;
} & Omit<SpanProps, "children">;
export declare function TraceStatus(props: TraceStatusProps): import("@solidjs/web").JSX.Element;
