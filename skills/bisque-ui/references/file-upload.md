# File Upload

Choosing files through the browser's picker or by dropping them, with a list of what was chosen.

Source after `bisque copy`: `<copy>/file-upload/file-upload.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import {
  FileUploadRoot,
  FileUploadDropZone,
  FileUploadTrigger,
  FileUploadInput,
  FileUploadItem,
  FileUploadItemPreview,
  FileUploadItemRemove,
  fileUpload,
} from "./bisque/file-upload/file-upload.rx"

<FileUploadRoot>
  <FileUploadDropZone>
    <FileUploadTrigger />
    <FileUploadInput />
  </FileUploadDropZone>
  <Files />
</FileUploadRoot>

// The list is yours: read the root's files from its context (or hold them yourself with `files`).
component Files() {
  c = use fileUpload
  <ul>
    {for file in c.files {
      <FileUploadItem file={file}>
        <FileUploadItemPreview />
        {file.name}
        <FileUploadItemRemove />
      </FileUploadItem>
    }}
  </ul>
}
```

## FileUploadRoot

Renders `<div>`. Holds the list of chosen files, applies the rules to every file however it arrives (picked or dropped), and keeps the native input holding exactly that list. Renders a `<div>`.

Props type: `FileUploadRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `files` | `File[]` |  | The chosen files. Pass it with `onFilesChange` to hold the list yourself. Without it the list starts empty: files have no default, and a form reset empties the input. |
| `onFilesChange` | `(files: File[]) => void` |  | Called with the whole new list after a pick, a drop, a removal, or a form reset that emptied it. Called in a change of its own, so it may start an upload (an action that awaits) without holding the list. |
| `onFilesReject` | `(rejections: FileRejection[]) => void` |  | Called with the files a pick or drop brought that weren't taken, each as `{ file, reasons }`. Reasons are `"wrong-type"`, `"too-large"`, `"too-small"`, `"too-many"`, `"directory"` (a dropped folder), or what `validate` returned. |
| `accept` | `string` |  | The types to take, as the input's `accept`: extensions (`".pdf"`), MIME types (`"image/png"`) and `"image/*"`, comma-separated. The picker offers only these; dropped files, which the browser doesn't check, are checked against it. |
| `multiple` | `boolean` | `false` | Lets the person choose several files at once, and adds each pick or drop to the list. Without it, a new file replaces the one chosen. |
| `maxFiles` | `number` |  | With `multiple`, the most files the list holds. Files past it are refused as `"too-many"`. |
| `maxFileSize` | `number` |  | The largest file taken, in bytes. Larger ones are refused as `"too-large"`. |
| `minFileSize` | `number` |  | The smallest file taken, in bytes. Smaller ones are refused as `"too-small"`. |
| `validate` | `(file: File) => FileValidateResult` |  | A check of your own, run on each file after the built-in ones. Return a reason (or several) to refuse the file; nothing, `""` or `[]` to take it. |
| `disabled` | `boolean` | `false` | Disables the input, the trigger and the remove buttons natively, and the drop zone stops taking drops. A FieldRoot's `disabled` does the same. |
| `required` | `boolean` | `false` | Sets the input's native `required`: the form, or the field, isn't valid until a file is chosen. |
| `name` | `string` | `the FieldRoot's name` | The name the files submit under: a native form posts them as `multipart/form-data` (give the form `enctype="multipart/form-data"`), and a Form's values carry the list under it. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the root is disabled. |

## FileUploadInput

Renders `<input>`. The native `<input type="file">`: it opens the picker and is what a form submits. It takes `accept`, `multiple`, `name` and `required` from the root, and `capture` or `webkitdirectory` directly. Use it as the visible control, styled with `::file-selector-button`, or hide it visually beside a FileUploadTrigger with `tabindex="-1"`. Don't hide it with `display: none` or `hidden`: a required input hidden that way stops the submit, but the browser can't focus it to say why. Inside a FieldRoot it is the field's control.

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Inside a FieldRoot: present while the list differs from the one it started with. |
| `data-filled` | Inside a FieldRoot: present while a file is chosen. |
| `data-invalid` | Inside a FieldRoot: present when the field is invalid. |
| `data-touched` | Inside a FieldRoot: present once the input has been focused and left. |
| `data-valid` | Inside a FieldRoot: present when the field has been validated and is valid. |

## FileUploadTrigger

Renders `<button>`. A `<button type="button">` that opens the picker by clicking the input during its own press. Natively disabled with the root; disabled while it had focus, it takes focus back when enabled again.

Props type: `ButtonProps`

## FileUploadDropZone

Renders `<div>`. An area files can be dropped on, as a `<div>`. Only a drag that carries files is the zone's: text and links dragged over it are left to the page. It takes the drop itself, so the browser doesn't open the file, and the files go through the root's rules. It has no role and isn't focusable: put a FileUploadTrigger in it or beside it for everyone who doesn't drag.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the root is disabled. A disabled zone doesn't take drops. |
| `data-dragging` | Present while files are dragged over the zone. It stays on while the drag crosses the zone's children. |
| `data-invalid` | Present while dragging, when the drag can already be seen to be refused: more files than the list has room for, or a MIME type that `accept` rules out. During a drag the page gets each file's MIME type but no name or size (measured in Chromium), so an extension in `accept`, or a size limit, is only applied on drop. |

## FileUploadItem

Renders `<li>`. One chosen file, as an `<li>`. Render one for each of the root's `files`, in a list of your own. It provides the file to the parts inside it as the `fileUploadItem` context (`file`, `name`, `size`, `type`).

Props type: `FileUploadItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `file` (required) | `File` |  | The file this item stands for: one of the root's `files`. |

## FileUploadItemRemove

Renders `<button>`. A `<button type="button">` that removes its item's file from the list and the input. Labelled "Remove <file name>" unless given an `aria-label`. If it had focus, focus moves to the next item's remove button, else the previous one's, else the trigger or the input.

Props type: `ButtonProps`

## FileUploadItemPreview

Renders `<img>`. An `<img>` of its item's file when the file is an image, from an object URL that is revoked when the item leaves. Renders nothing for other files. Its `alt` is `""` unless given one, since the file's name is beside it.

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `FileUploadContext` is `use fileUpload`.
- `FieldContext` is `use field`, from `<copy>/field/context.rx`.
- `FileUploadItemContext` is `use fileUploadItem`.
- `fileUploadInput(c: FileUploadContext, f: FieldContext | undefined)`: The native <input type="file">: it opens the picker, carries `accept`, `multiple`, `name` and `required` from the root, and submits the list with its form. Inside a FieldRoot it is the field's control, so a FieldLabel names it and opens the picker. Pass `capture` or `webkitdirectory` here; the browser handles them.  It can be the visible control (style it with `::file-selector-button`), or be hidden beside a FileUploadTrigger. Hide it visually rather than with `display: none` or `hidden`, and take it out of the tab order with `tabindex="-1"`: a required input hidden that way still blocks the submit, but the browser can't focus it to say why (file-upload.platform.browser.test.ts).
- `fileUploadTrigger(c: FileUploadContext)`: A button that opens the picker. It calls the input's `click()` during its own press, which opened the picker in all three engines; `showPicker()` opened none that a test could see in WebKit. Use it with a visually hidden FileUploadInput. It is natively disabled with the root.
- `fileUploadItemRemove(c: FileUploadContext, item: FileUploadItemContext)`: Removes its item's file from the list. Labelled "Remove <file name>" unless given an `aria-label`. When it had focus, focus moves to the next item's remove button (else the previous one's, else the trigger or input), so a keyboard user isn't dropped at the top of the page.
- `fileSize(bytes: number)`: A file size for people: "512 bytes", "1.5 kB", "20 MB", in the page's language (powers of 1000).

## Functions

From `<copy>/functions.js`:

```ts
// A URL that shows a file that was picked, revoked when the file changes.
createObjectUrl(file: Blob | undefined): string | undefined

// A size as text, such as "1.2 MB".
formatFileSize(bytes: number, locale: string | undefined): string
```
