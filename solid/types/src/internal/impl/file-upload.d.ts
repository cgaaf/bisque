// Generated from src: change that.

import { type Accessor } from "solid-js";
type MaybeInput = HTMLInputElement | undefined;
type MaybeElement = HTMLElement | undefined;
/** Why a file was not taken. A string returned by the root's `validate` is passed through as it is. */
export type FileRejectionReason = "too-large" | "too-small" | "wrong-type" | "too-many" | "directory" | (string & {});
/** A file that was chosen or dropped and not taken, with every reason it failed. */
export type FileRejection = {
    file: File;
    reasons: FileRejectionReason[];
};
/** What `validate` returns for a file: a reason or reasons it fails; nothing, "" or [] when it passes. */
export type FileValidateResult = string | string[] | null | undefined;
/** The root's rules for a file. */
export type FileRules = {
    accept: string | undefined;
    multiple: boolean;
    maxFiles: number | undefined;
    maxFileSize: number | undefined;
    minFileSize: number | undefined;
    validate: ((file: File) => FileValidateResult) | undefined;
};
/** The list after a pick or a drop, the files it took, and what was refused. */
export type FileCheck = {
    files: File[];
    added: File[];
    rejected: FileRejection[];
};
/** What a drop zone shows while something is dragged over it. */
export type DropZoneState = {
    dragging: boolean;
    invalid: boolean;
};
/** What a drop zone needs to judge a drag: whether it takes drops, the root's `accept`, and how many more fit. */
export type DropZoneOptions = {
    disabled: boolean;
    accept: string | undefined;
    room: number;
};
/** Whether `file` is one `accept` allows: by extension, MIME type or `type/*`. An empty `accept` allows any. */
export declare function acceptsFile(file: File, accept: string | undefined): boolean;
/** How many files the list holds at most: `maxFiles` with `multiple`, one without. */
export declare function fileLimit(rules: Pick<FileRules, "multiple" | "maxFiles">): number;
/**
 * The list after `incoming` files were chosen or dropped onto `current`. With `multiple` they are added to the
 * list; without it they replace it. Each file is checked against `accept`, the size limits and `validate`, and a
 * file that passes is still refused (`too-many`) once the list is full. A file that fails takes no room. A pick
 * or drop that takes nothing leaves the list as it was, with or without `multiple`.
 */
export declare function checkFiles(current: readonly File[], incoming: readonly File[], rules: FileRules): FileCheck;
/** The list without `file`. */
export declare function withoutFile(files: readonly File[], file: File): File[];
/**
 * Moves focus on from a remove button that is about to leave the document with its item: to the next item's
 * remove button, else the previous one's, else the root's trigger, else its input. Does nothing unless the button
 * has focus. The move happens once the item is gone (the next frame), and only if focus fell to the body.
 */
export declare function handOffFocus(button: HTMLElement): void;
/** The files an input holds, as an array. */
export declare function filesOf(input: HTMLInputElement): File[];
/**
 * Keeps a native file input holding exactly `files`, so the list is what the form submits and what `required`
 * checks. The list changes three ways the input doesn't: a drop, a removal, and a controlled owner's state; each
 * is written into the input. The browser changes the input itself when the picker closes (it replaces the
 * selection, where the root may add to it, refuse a file, or wait for its owner): the input is set back once the
 * pick's changes have all run, a microtask after `change`, as `createCheckedInput` does for a checkbox.
 * `revision` writes the list again when it changes: after a form reset, which empties the input.
 */
export declare function createFileInput(element: Accessor<MaybeInput>, files: Accessor<File[]>, revision: Accessor<number>): void;
/**
 * A drop zone for files: `dragging` while files are dragged over the element, `invalid` with it when the drag can
 * already be seen to be refused (see `refusesDrag`), and `onDrop` with the dropped files.
 *
 * - Only a drag that carries files is the zone's. Text, links and elements dragged over it are left alone, so they
 *   still reach an input inside it, and its default is not prevented.
 * - `dragover` and `drop` are prevented only while the zone takes drops (not `disabled`): that is what makes it a
 *   drop target, and what stops the browser opening the dropped file in place of the page. A disabled zone is not
 *   a target, so the browser does with the drop what it would without the zone.
 * - A file input inside the zone would take a drop itself; the zone's prevented `drop` cancels that, so a drop is
 *   handled once, here, by the root's rules.
 * - `dragenter` and `dragleave` fire for every child the pointer crosses, in an order that differs between
 *   engines. The zone counts as dragged over while any element it has been entered through hasn't been left; an
 *   element removed during the drag never fires `dragleave`, so entries no longer inside the zone are dropped.
 */
export declare function createDropZone(element: Accessor<MaybeElement>, options: Accessor<DropZoneOptions>, onDrop: (files: File[]) => void): Accessor<DropZoneState>;
/**
 * An object URL for `file` while it is an image (`image/*`), revoked when the file changes or the caller is
 * disposed; undefined otherwise.
 */
export declare function createObjectUrl(file: Accessor<Blob | undefined>): Accessor<string | undefined>;
/** A file size for people: "512 bytes", "1.5 kB", "20 MB" in the page's language, in powers of 1000. */
export declare function formatFileSize(bytes: number, locale?: string): string;
export {};
