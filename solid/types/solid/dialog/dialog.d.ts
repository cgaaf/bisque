// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type ButtonProps, type DialogElementProps, type HeadingProps, type ParagraphProps, type PartProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type DialogContext = {
    open: boolean;
    mounted: () => boolean;
    modal: boolean;
    role: "dialog" | "alertdialog";
    popupId: string;
    titleId: string | undefined;
    descriptionId: string | undefined;
    setOpen: (open: boolean) => void;
    setPopup: (element: HTMLDialogElement) => void;
    setTitleId: (id: string | undefined) => void;
    setDescriptionId: (id: string | undefined) => void;
};
export declare const dialog: import("solid-js").Context<Accessor<DialogContext>>;
export type DialogRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    modal?: boolean;
    dismissible?: boolean;
    disablePointerDismissal?: boolean;
    role?: "dialog" | "alertdialog";
    children?: JSX.Element;
};
export declare function DialogRoot(props: DialogRootProps): JSX.Element;
export declare function dialogTrigger(c: Accessor<DialogContext>): Accessor<PartProps>;
export declare function DialogTrigger(props: ButtonProps): JSX.Element;
export declare function dialogPopup(c: Accessor<DialogContext>): Accessor<PartProps>;
export declare function DialogPopup(props: DialogElementProps): JSX.Element;
export declare function DialogTitle(props: HeadingProps): JSX.Element;
export declare function DialogDescription(props: ParagraphProps): JSX.Element;
export declare function dialogClose(c: Accessor<DialogContext>): Accessor<PartProps>;
export declare function DialogClose(props: ButtonProps): JSX.Element;
