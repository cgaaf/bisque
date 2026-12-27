// Generated from src: change that.

import { type ButtonProps, type DialogElementProps, type HeadingProps, type ParagraphProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";
export type AlertDialogRootProps = {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: JSX.Element;
};
export declare function AlertDialogRoot(props: AlertDialogRootProps): JSX.Element;
export declare function AlertDialogTrigger(props: ButtonProps): JSX.Element;
export declare function AlertDialogPopup(props: DialogElementProps): JSX.Element;
export declare function AlertDialogTitle(props: HeadingProps): JSX.Element;
export declare function AlertDialogDescription(props: ParagraphProps): JSX.Element;
export declare function AlertDialogClose(props: ButtonProps): JSX.Element;
