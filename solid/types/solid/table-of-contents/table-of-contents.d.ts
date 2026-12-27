// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type NavProps, type AnchorProps, type SpanProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type TableOfContentsRect = {
    top: number;
    left: number;
    width: number;
    height: number;
};
export type TableOfContentsContext = {
    activeId: string | undefined;
    rect: TableOfContentsRect | undefined;
};
export declare const tableOfContents: import("solid-js").Context<Accessor<TableOfContentsContext>>;
export type TableOfContentsRootProps = {
    activeId?: string;
    onActiveChange?: (id: string | undefined) => void;
    offset?: number;
    container?: HTMLElement;
    children?: JSX.Element;
} & Omit<NavProps, "children">;
export declare function TableOfContentsRoot(props: TableOfContentsRootProps): JSX.Element;
export declare function tableOfContentsLink(c: Accessor<TableOfContentsContext>, href: Accessor<string | undefined>): Accessor<PartProps>;
export type TableOfContentsLinkProps = {
    href?: string;
} & Omit<AnchorProps, "href">;
export declare function TableOfContentsLink(props: TableOfContentsLinkProps): JSX.Element;
export declare function tableOfContentsIndicator(c: Accessor<TableOfContentsContext>): Accessor<PartProps>;
export declare function TableOfContentsIndicator(props: SpanProps): JSX.Element;
