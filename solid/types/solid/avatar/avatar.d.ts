// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type SpanProps, type ImageProps } from "../types.tsx";
export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";
export type AvatarImageSlot = {
    add: (status: any) => void;
    remove: (status: any) => void;
    root: () => HTMLElement | undefined;
    setRoot: (element: HTMLElement) => void;
};
export type AvatarContext = {
    imageLoadingStatus: ImageLoadingStatus;
    slot: AvatarImageSlot;
};
export declare const avatar: import("solid-js").Context<Accessor<AvatarContext>>;
export declare function AvatarRoot(props: SpanProps): import("@solidjs/web").JSX.Element;
export type AvatarImageProps = {
    src?: string;
    srcset?: string;
    crossorigin?: "anonymous" | "use-credentials" | "";
    referrerpolicy?: Exclude<ReferrerPolicy, "">;
    onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
} & Omit<ImageProps, "src" | "srcset" | "crossorigin" | "referrerpolicy">;
export declare function AvatarImage(props: AvatarImageProps): import("@solidjs/web").JSX.Element;
export type AvatarFallbackProps = {
    delay?: number;
} & SpanProps;
export declare function AvatarFallback(props: AvatarFallbackProps): import("@solidjs/web").JSX.Element;
