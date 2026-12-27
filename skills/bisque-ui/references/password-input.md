# Password Input

A password field with a button that shows what was typed.

Source after `bisque copy`: `<copy>/password-input/password-input.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { PasswordInputRoot, PasswordInputControl, PasswordInputToggle } from "./bisque/password-input/password-input.rx"

<PasswordInputRoot>
  <PasswordInputControl aria-label="Password" />
  <PasswordInputToggle aria-label="Show password" />
</PasswordInputRoot>
```

## PasswordInputRoot

Renders `<div>`. Holds whether the password is shown. It renders a `<div>` around the field and its button.

Props type: `PasswordInputRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` | `boolean` |  | Whether the password is shown. Pass it with `onVisibleChange` to control it. |
| `defaultVisible` | `boolean` | `false` | Whether the password is shown at first. |
| `onVisibleChange` | `(visible: boolean) => void` |  | Called when the button is pressed, and when a submit, a reset or leaving the page hides the password. |
| `disabled` | `boolean` | `false` | Disables the field and its button. |

| Data attribute | Meaning |
| --- | --- |
| `data-capslock` | Present while the field has focus and Caps Lock is on. It is known from the first key or click in the field. |
| `data-disabled` | Present when the field is disabled. |
| `data-pressed` | Present when pressed. |
| `data-visible` | Present while the password is shown. |

## PasswordInputControl

Renders `<input>`. The native `<input>`, with [Input](../input/)'s props. It asks for `autocomplete="current-password"` unless told otherwise, and turns off capitalisation, correction and spell checking, which some browsers do on a server.

Props type: `InputComponentProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The input's value. Pass it with `onValueChange` to control the input. |
| `defaultValue` | `string` |  | The value at first, when the input isn't controlled. The first value is also the input's `value` attribute: what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  | Called with the new value on every input, and once when a form reset changes an uncontrolled input. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## PasswordInputToggle

Renders `<button>`. The `<button>` that shows and hides the password. It is a toggle button, so its label stays the same and `aria-pressed` says whether the password is shown.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the part is disabled. |
| `data-pressed` | Present when pressed. |
| `data-visible` | Present while the password is shown. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `PasswordInputContext` is `use passwordInput`.
- `passwordInputToggle(c: PasswordInputContext)`: Shows and hides the text. Give it an `aria-label` that says "Show password" both ways: `aria-pressed` says whether it is on.
