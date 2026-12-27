# Native Select

The browser's own select, for a short list, that works with Field.

Source after `bisque copy`: `<copy>/native-select/native-select.rx`. Parts are named exports of that file.

## Anatomy

```rx
import { NativeSelect } from "./bisque/native-select/native-select.rx"

<NativeSelect defaultValue="b">
  <option value="a">A</option>
  <option value="b">B</option>
</NativeSelect>
```

## NativeSelect

Renders `<select>`. A native `<select>` for your own `<option>` elements; every attribute is passed through except `multiple`. Inside a FieldRoot it is the field's control: labelled and described by the field's parts, named and disabled with it, and validated by it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The value of the selected option. Pass it with `onValueChange` to control the select. It holds while options arrive or change; while no option has it, nothing is selected. |
| `defaultValue` | `string` |  | The value at first, when the select isn't controlled, and what a form reset puts back. Without it, the browser's choice: the first option, or the one with `selected`. |
| `onValueChange` | `(value: string) => void` |  | Called with the value when another option is chosen, and once when a form reset changes an uncontrolled select. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Inside a FieldRoot: present while the value differs from the one it started with. |
| `data-filled` | Inside a FieldRoot: present while the selected option's value isn't empty. |
| `data-invalid` | Inside a FieldRoot: present when the field is invalid. |
| `data-touched` | Inside a FieldRoot: present once the select has been focused and left. |
| `data-valid` | Inside a FieldRoot: present when the field has been validated and passed. |
