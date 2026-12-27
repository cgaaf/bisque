// Generated from src: change that.

import { type Accessor } from "solid-js";
import { type FieldContext } from "../field/context.tsx";
import { type DivProps, type InputProps, type ButtonProps, type ListItemProps, type ImageProps, type PartProps, type FileRejection, type FileValidateResult } from "../types.tsx";
export type FileUploadContext = {
    files: File[];
    accept: string | undefined;
    multiple: boolean;
    disabled: boolean;
    required: boolean;
    name: string | undefined;
    room: number;
    input: HTMLInputElement | undefined;
    addFiles: (files: File[]) => void;
    removeFile: (file: File) => void;
    clearFiles: () => void;
    setInput: (element: HTMLInputElement) => void;
};
export declare const fileUpload: import("solid-js").Context<Accessor<FileUploadContext>>;
export type FileUploadRootProps = {
    files?: File[];
    onFilesChange?: (files: File[]) => void;
    onFilesReject?: (rejections: FileRejection[]) => void;
    accept?: string;
    multiple?: boolean;
    maxFiles?: number;
    maxFileSize?: number;
    minFileSize?: number;
    validate?: (file: File) => FileValidateResult;
    disabled?: boolean;
    required?: boolean;
    name?: string;
} & DivProps;
export declare function FileUploadRoot(props: FileUploadRootProps): import("@solidjs/web").JSX.Element;
export declare function fileUploadInput(c: Accessor<FileUploadContext>, f: Accessor<FieldContext | undefined>): Accessor<PartProps>;
export declare function FileUploadInput(props: Omit<InputProps, "type" | "name" | "accept" | "multiple" | "required" | "disabled" | "value" | "children">): import("@solidjs/web").JSX.Element;
export declare function fileUploadTrigger(c: Accessor<FileUploadContext>): Accessor<PartProps>;
export declare function FileUploadTrigger(props: ButtonProps): import("@solidjs/web").JSX.Element;
export declare function FileUploadDropZone(props: DivProps): import("@solidjs/web").JSX.Element;
export type FileUploadItemContext = {
    file: File;
    name: string;
    size: number;
    type: string;
};
export declare const fileUploadItem: import("solid-js").Context<Accessor<FileUploadItemContext>>;
export type FileUploadItemProps = {
    file: File;
} & ListItemProps;
export declare function FileUploadItem(props: FileUploadItemProps): import("@solidjs/web").JSX.Element;
export declare function fileUploadItemRemove(c: Accessor<FileUploadContext>, item: Accessor<FileUploadItemContext>): Accessor<PartProps>;
export declare function FileUploadItemRemove(props: ButtonProps): import("@solidjs/web").JSX.Element;
export declare function FileUploadItemPreview(props: Omit<ImageProps, "src" | "children">): import("@solidjs/web").JSX.Element;
export declare function fileSize(bytes: number): string;
