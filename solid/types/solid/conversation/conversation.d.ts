// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type DivProps, type PartProps } from "../types.tsx";
export type ConversationContext = {
    atEnd: boolean;
    isCurrent: (id: string) => boolean;
    scrollToEnd: () => void;
    focusViewport: () => void;
    setViewport: (element: HTMLElement) => void;
};
export declare const conversation: import("solid-js").Context<Accessor<ConversationContext>>;
export declare function ConversationRoot(props: DivProps): import("@solidjs/web").JSX.Element;
export type ConversationViewportProps = {
    busy?: boolean;
} & DivProps;
export declare function ConversationViewport(props: ConversationViewportProps): import("@solidjs/web").JSX.Element;
export declare function conversationTurn(c: Accessor<ConversationContext>): Accessor<PartProps>;
export declare function ConversationTurn(props: DivProps): import("@solidjs/web").JSX.Element;
export declare function conversationScrollButton(c: Accessor<ConversationContext>): Accessor<PartProps>;
export declare function ConversationScrollButton(props: ButtonProps): import("@solidjs/web").JSX.Element;
