# Textarea

A native multi-line text field that works with Field.

Source after `bisque copy`: `<copy>/textarea/textarea.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { Textarea } from "./bisque/textarea/textarea.rx"

<Textarea />
```

## Textarea

Renders `<textarea>`. A native `<textarea>`; every attribute is passed through. Inside a FieldRoot it is the field's control: labelled and described by the field's parts, named and disabled with it, and validated by it.

Props type: `TextareaComponentProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text. Pass it with `onValueChange` to control the textarea. |
| `defaultValue` | `string` |  | The text at first, when the textarea isn't controlled, and what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text on every input, and once when a form reset changes an uncontrolled textarea. |
| `submitShortcut` | `"enter" \| "mod+enter"` |  | Which keys submit the textarea's form: `enter` (Shift+Enter starts a new line) or `mod+enter` (Command or Control with Enter). Without it, Enter always starts a new line. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Inside a FieldRoot: present while the value differs from the one it started with. |
| `data-filled` | Inside a FieldRoot: present while the textarea isn't empty. |
| `data-invalid` | Inside a FieldRoot: present when the field is invalid. |
| `data-touched` | Inside a FieldRoot: present once the textarea has been focused and left. |
| `data-valid` | Inside a FieldRoot: present when the field has been validated and passed. |
