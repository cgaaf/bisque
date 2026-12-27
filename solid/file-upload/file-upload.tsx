// Generated from src/file-upload/file-upload.rx: change that.

// Choosing files, through the browser's picker or by dropping them on a zone, with a list of the chosen files that
// can be removed. Base UI has no such component; the set of parts is the one Ark UI (FileUpload), React Aria
// (FileTrigger, DropZone) and Kobalte ship, cut to those that carry behaviour. WAI-ARIA has no drop-zone pattern: keyboard and screen-reader users choose files through the
// picker (the Trigger or the Input), which does everything a drop does.
//
// The family is thin on purpose. It stands on a native <input type="file">, which owns the picker, `accept`,
// `multiple`, `capture`, `webkitdirectory`, label association, form submission (multipart) and `required`
// validation. The input stays the single source of truth for what submits: every change to the list (a pick, a
// drop, a removal, a controlled `files`) is written into it with a DataTransfer, which all three engines allow
// (file-upload.platform.browser.test.ts), so a native form posts exactly the files the list shows.
//
// What the library adds: a list the person can add to and remove from (the native picker replaces its selection),
// the root's rules applied to every file however it arrived (`accept` is not enforced by the browser for a drop),
// rejections with their reasons, a drop zone's drag state, removal buttons that keep focus in the list, and the
// Field wiring. Uploading is not in scope: the family hands the app `File` objects through `onFilesChange`, and
// the app sends them, tracks progress and retries.
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  omit,
  onFlush,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createFormReset } from "../../src/internal/impl/field.ts";
import { clickElement } from "../internal/dom.ts";
import { createFocusKeeper } from "../../src/internal/impl/focus-keeper.ts";
import {
  checkFiles,
  fileLimit,
  withoutFile,
  filesOf,
  handOffFocus,
  createFileInput,
  createDropZone,
  createObjectUrl,
  formatFileSize,
} from "../../src/internal/impl/file-upload.ts";
import { field, fieldInputProps, type FieldContext } from "../field/context.tsx";
import {
  type DivProps,
  type InputProps,
  type ButtonProps,
  type ListItemProps,
  type ImageProps,
  type PartProps,
  type FileRejection,
  type FileValidateResult,
} from "../types.tsx";

export type FileUploadContext = {
  // The chosen files, in the order they were added.
  files: File[];
  accept: string | undefined;
  multiple: boolean;
  disabled: boolean;
  required: boolean;
  // The name the files submit under.
  name: string | undefined;
  // How many more files the list takes (Infinity without a limit). Without `multiple` a new file replaces the one
  // there, so this is 1.
  room: number;
  // The native input, once FileUploadInput has rendered.
  input: HTMLInputElement | undefined;
  // Checks files against the root's rules and adds those that pass (replaces, without `multiple`).
  addFiles: (files: File[]) => void;
  removeFile: (file: File) => void;
  clearFiles: () => void;
  setInput: (element: HTMLInputElement) => void;
};

export const fileUpload = createContext<Accessor<FileUploadContext>>();

export type FileUploadRootProps = {
  // The chosen files, controlled. Files have no meaningful default (nothing can be chosen for the person, and a
  // form reset empties the input), so an uncontrolled list starts empty.
  files?: File[];
  // Called with the whole new list after a pick, a drop, a removal or a form reset.
  onFilesChange?: (files: File[]) => void;
  // Called with the files a pick or drop brought that weren't taken, each with its reasons: "wrong-type",
  // "too-large", "too-small", "too-many", or a reason `validate` returned.
  onFilesReject?: (rejections: FileRejection[]) => void;
  // The file types to take, as the input's `accept`: extensions (".pdf"), MIME types ("image/png") and "image/*".
  // The picker offers only these, and dropped files are checked against it.
  accept?: string;
  // Lets the person choose several files, and adds each pick or drop to the list instead of replacing it.
  multiple?: boolean;
  // The most files the list holds, with `multiple`. Files past it are refused as "too-many".
  maxFiles?: number;
  // In bytes.
  maxFileSize?: number;
  // In bytes.
  minFileSize?: number;
  // A check of your own, run on each file after the built-in ones: return a reason (or reasons) to refuse it.
  validate?: (file: File) => FileValidateResult;
  disabled?: boolean;
  // At least one file must be chosen before the form submits: the input's own `required`.
  required?: boolean;
  // The name the files submit under with a native form (multipart/form-data). Default: the FieldRoot's name.
  name?: string;
} & DivProps;

export function FileUploadRoot(props: FileUploadRootProps) {
  // The owner's handlers are called in a change of their own (`onFlush`): one that starts an upload holds its
  // change until the answer lands, and the list would be held with it.
  const notify = action(function* (next: File[]): Generator<unknown, void, any> {
    if (props.onFilesChange) {
      const report = props.onFilesChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const notifyReject = action(function* (rejected: FileRejection[]): Generator<unknown, void, any> {
    if (props.onFilesReject) {
      const report = props.onFilesReject;
      onFlush(() => {
        report(rejected);
      });
    }
  });
  const commit = action(function* (next: File[]): Generator<unknown, void, any> {
    if (givenFiles() === undefined) {
      setUncontrolled(next);
    }
    notify(next);
  });
  const addFiles = action(function* (incoming: File[]): Generator<unknown, void, any> {
    if (isDisabled() || incoming.length === 0) {
      return;
    }
    const result = checkFiles(current(), incoming, {
      accept: props.accept,
      multiple: props.multiple ?? false,
      maxFiles: props.maxFiles,
      maxFileSize: props.maxFileSize,
      minFileSize: props.minFileSize,
      validate: props.validate,
    });
    // The change first, then the refusals: an app that clears its messages on a change and writes them on a
    // refusal shows this pick's.
    if (result.added.length > 0) {
      commit(result.files);
    }
    if (result.rejected.length > 0) {
      notifyReject(result.rejected);
    }
  });
  const removeFile = action(function* (file: File): Generator<unknown, void, any> {
    if (isDisabled()) {
      return;
    }
    commit(withoutFile(current(), file));
  });
  const clearFiles = action(function* (): Generator<unknown, void, any> {
    if (current().length > 0) {
      commit([]);
    }
  });
  // The browser has emptied the input. Uncontrolled, the list is emptied with it and the change reported; a
  // controlled owner is told and decides, and the input is given its list again meanwhile.
  const reset = action(function* (): Generator<unknown, void, any> {
    setRevision(revision() + 1);
    const had = current().length > 0;
    if (givenFiles() === undefined) {
      setUncontrolled([]);
    }
    if (had) {
      notify([]);
    }
    if (f()) {
      f()!.reset(givenFiles() ?? []);
    }
  });
  const setInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    writeInput(element);
    if (f()) {
      f()!.setInput(element);
    }
  });
  const f = useContext(field);
  const [uncontrolled, setUncontrolled] = createSignal<File[]>([]);
  // Counts form resets, so the input is given the list again after one empties it (createFileInput).
  const [revision, setRevision] = createSignal(0);
  const [input, writeInput] = createSignal<HTMLInputElement | undefined>(undefined);
  // `files` and `disabled` are often read from an answer that can fail: that failure is the app's to show.
  const safe: FileUploadRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["files", "disabled"],
    ["disabled"],
  );
  const givenFiles = createMemo(() => safe.files);
  const givenDisabled = createMemo(() => latest(() => safe.disabled) ?? false);
  const current = createMemo(() => givenFiles() ?? uncontrolled());
  const isMultiple = createMemo(() => latest(() => props.multiple) ?? false);
  const isDisabled = createMemo(() => givenDisabled() || (f()?.disabled ?? false));
  const isRequired = createMemo(() => latest(() => props.required) ?? false);
  const acceptValue = createMemo(() => latest(() => props.accept));
  const limit = createMemo(() =>
    fileLimit({ multiple: isMultiple(), maxFiles: latest(() => props.maxFiles) }),
  );
  const room = createMemo(() => (isMultiple() ? limit() - current().length : 1));
  const inputName = createMemo(() => latest(() => props.name) ?? f()?.name);
  // A copy: a list source is a store whose writes replace its contents in place, so `current` stays the same
  // object across changes and an effect on it wouldn't see one.
  const snapshot = createMemo(() => [...current()]);
  createFileInput(input, current, revision);
  createFormReset(input, reset);
  const own = createMemo(() => ({
    "data-bisque-file-upload": "",
    "data-disabled": isDisabled() ? "" : undefined,
  }));
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "files",
        "onFilesChange",
        "onFilesReject",
        "accept",
        "multiple",
        "maxFiles",
        "maxFileSize",
        "minFileSize",
        "validate",
        "disabled",
        "required",
        "name",
      ]),
    ),
  );
  watch(
    () => [snapshot()] as const,
    ([$0]) => {
      if (f()) {
        f()!.setValue($0);
      }
    },
  );
  return (
    <FileUploadProvider
      value={createMemo(() => ({
        files: current(),
        accept: acceptValue(),
        multiple: isMultiple(),
        disabled: isDisabled(),
        required: isRequired(),
        name: inputName(),
        room: room(),
        input: input(),
        addFiles: addFiles,
        removeFile: removeFile,
        clearFiles: clearFiles,
        setInput: setInput,
      }))}
    >
      <div {...merged()}>{safe.children}</div>
    </FileUploadProvider>
  );
}

// The native <input type="file">: it opens the picker, carries `accept`, `multiple`, `name` and `required` from the
// root, and submits the list with its form. Inside a FieldRoot it is the field's control, so a FieldLabel names it
// and opens the picker. Pass `capture` or `webkitdirectory` here; the browser handles them.
//
// It can be the visible control (style it with `::file-selector-button`), or be hidden beside a FileUploadTrigger.
// Hide it visually rather than with `display: none` or `hidden`, and take it out of the tab order with
// `tabindex="-1"`: a required input hidden that way still blocks the submit, but the browser can't focus it to say
// why (file-upload.platform.browser.test.ts).
export function fileUploadInput(
  c: Accessor<FileUploadContext>,
  f: Accessor<FieldContext | undefined>,
): Accessor<PartProps> {
  const change = action(function* (
    event: Event & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().addFiles(filesOf(event.currentTarget));
  });
  const writeInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    c().setInput(element);
  });
  const setInput = createRef(writeInput);
  const inField = fieldInputProps(f);
  // Plain values first: the context is a new object whenever the list changes, and the props object should be
  // rebuilt only when one of these does.
  const name = createMemo(() => c().name);
  const accept = createMemo(() => c().accept);
  const multiple = createMemo(() => c().multiple);
  const required = createMemo(() => c().required);
  const disabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() =>
    mergeProps(inField(), {
      type: "file",
      name: name(),
      accept: accept(),
      multiple: multiple() ? true : undefined,
      required: required() ? true : undefined,
      disabled: disabled() ? true : undefined,
      ref: setInput,
      onChange: change,
    }),
  );
}

export function FileUploadInput(
  props: Omit<
    InputProps,
    "type" | "name" | "accept" | "multiple" | "required" | "disabled" | "value" | "children"
  >,
) {
  const c = useContext(fileUpload);
  const f = useContext(field);
  const own = fileUploadInput(c, f);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

// A button that opens the picker. It calls the input's `click()` during its own press, which opened the picker in
// all three engines; `showPicker()` opened none that a test could see in WebKit. Use it with a visually hidden
// FileUploadInput. It is natively disabled with the root.
export function fileUploadTrigger(c: Accessor<FileUploadContext>): Accessor<PartProps> {
  const open = action(function* (): Generator<unknown, void, any> {
    clickElement(c().input);
  });
  const disabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() => ({
    type: "button",
    disabled: disabled() ? true : undefined,
    "data-bisque-file-trigger": "",
    onClick: open,
  }));
}

export function FileUploadTrigger(props: ButtonProps) {
  const writeElement = action(function* (button: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(button);
  });
  const c = useContext(fileUpload);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  // Disabled while it had focus (`disabled={pending? upload}`), it takes focus back when re-enabled.
  createFocusKeeper(
    element,
    createMemo(() => c().disabled),
  );
  const base = fileUploadTrigger(c);
  const own = createMemo(() => ({ ...base(), ref: setElement }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// An area files can be dropped on. Only a drag that carries files is the zone's: text and links dragged over it
// are left to the page. It is not focusable and has no role: put a FileUploadTrigger in it (or beside it) for
// everyone who doesn't drag. Dropped files go through the root's rules like picked ones.
export function FileUploadDropZone(props: DivProps) {
  const writeElement = action(function* (zone: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(zone);
  });
  const drop = action(function* (files: File[]): Generator<unknown, void, any> {
    c().addFiles(files);
  });
  const c = useContext(fileUpload);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const setElement = createRef(writeElement);
  const isDisabled = createMemo(() => c().disabled);
  const accept = createMemo(() => c().accept);
  const room = createMemo(() => c().room);
  const options = createMemo(() => ({ disabled: isDisabled(), accept: accept(), room: room() }));
  const drag = createDropZone(element, options, drop);
  const own = createMemo(() => ({
    "data-dragging": drag().dragging ? "" : undefined,
    "data-invalid": drag().dragging && drag().invalid ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    ref: setElement,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The file an item stands for, for the parts inside it (FileUploadItemRemove, FileUploadItemPreview) and a
// consumer's own.
export type FileUploadItemContext = {
  file: File;
  name: string;
  // In bytes; `fileSize(size)` formats it.
  size: number;
  // The MIME type, "" when the browser doesn't know it.
  type: string;
};

export const fileUploadItem = createContext<Accessor<FileUploadItemContext>>();

export type FileUploadItemProps = {
  // The file this item stands for: one of the root's `files`.
  file: File;
} & ListItemProps;

// One chosen file, as an <li>: render it for each of the root's `files`, in a list of your own.
export function FileUploadItem(props: FileUploadItemProps) {
  const rest = omit(props, "file", "children");
  return (
    <FileUploadItemProvider
      value={createMemo(() => ({
        file: props.file,
        name: props.file.name,
        size: props.file.size,
        type: props.file.type,
      }))}
    >
      <li {...rest}>{props.children}</li>
    </FileUploadItemProvider>
  );
}

// Removes its item's file from the list. Labelled "Remove <file name>" unless given an `aria-label`. When it had
// focus, focus moves to the next item's remove button (else the previous one's, else the trigger or input), so a
// keyboard user isn't dropped at the top of the page.
export function fileUploadItemRemove(
  c: Accessor<FileUploadContext>,
  item: Accessor<FileUploadItemContext>,
): Accessor<PartProps> {
  const remove = action(function* (
    event: MouseEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    handOffFocus(event.currentTarget);
    c().removeFile(item().file);
  });
  const name = createMemo(() => item().name);
  const disabled = createMemo(() => c().disabled);
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-label": `Remove ${name()}`,
    disabled: disabled() ? true : undefined,
    "data-bisque-file-remove": "",
    onClick: remove,
  }));
}

export function FileUploadItemRemove(props: ButtonProps) {
  const c = useContext(fileUpload);
  const item = useContext(fileUploadItem);
  const own = fileUploadItemRemove(c, item);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A thumbnail of its item's file when the file is an image: an <img> showing an object URL, which is revoked when
// the item leaves. Renders nothing for other files. Its `alt` is "" by default, as the file's name is beside it.
export function FileUploadItemPreview(props: Omit<ImageProps, "src" | "children">) {
  const item = useContext(fileUploadItem);
  const url = createObjectUrl(createMemo(() => item().file));
  const merged = createMemo(() => latest(() => mergeProps({ alt: "" }, props)));
  return (
    <Show when={url() !== undefined}>
      <img {...merged()} src={url()} />
    </Show>
  );
}

// A file size for people: "512 bytes", "1.5 kB", "20 MB", in the page's language (powers of 1000).
export function fileSize(bytes: number): string {
  return formatFileSize(bytes, undefined);
}

// A context is its own provider. These are names JSX takes for a component.
const FileUploadProvider = fileUpload;
const FileUploadItemProvider = fileUploadItem;
