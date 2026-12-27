# Token Input

A text with tokens in it, such as people who are mentioned and files that are attached.

Source after `bisque copy`: `<copy>/token-input/token-input.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { TokenInput } from "./bisque/token-input/token-input.rx"

<TokenInput
  aria-label="Message"
  placeholder="Write a message"
  value={text}
  onValueChange={(next) => { text := next }}
/>
```

## TokenInput

Renders `<div>`. The text and its tokens. Inside a FieldRoot it is the field's control. A hidden `<textarea>` beside it holds the value for the form.

Props type: `TokenInputProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text, with each token written as `[@label](type:value)`. Pass it with `onValueChange` to control the input. A value from outside replaces the content, and what could be undone with it. |
| `defaultValue` | `string` |  | The text at first, when the input isn't controlled, and what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text after each edit, and once when a form reset changes an uncontrolled input. |
| `placeholder` | `string` |  | What to show while it is empty, as `aria-placeholder`. Show it in a `::before`. |
| `name` | `string` |  | The name the text is submitted under. Default: its field's. |
| `required` | `boolean` |  | Whether the form needs a text. |
| `disabled` | `boolean` |  | Whether it can be focused, changed and submitted. |
| `readOnly` | `boolean` |  | Whether it can only be read. It can still be focused, and is submitted. |
| `submitShortcut` | `"enter" \| "mod+enter"` |  | Which keys submit its form: `enter` (Shift+Enter starts a new line) or `mod+enter` (Command or Control with Enter). Without it, Enter always starts a new line. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Inside a FieldRoot: present while the value differs from the one it started with. |
| `data-disabled` | Present when the input is disabled. |
| `data-empty` | Present while it holds nothing. |
| `data-filled` | Inside a FieldRoot: present while the input isn't empty. |
| `data-focused` | Inside a FieldRoot: present while the input has focus. |
| `data-invalid` | Inside a FieldRoot: present when the field is invalid. |
| `data-readonly` | Present when the input is read-only. |
| `data-touched` | Inside a FieldRoot: present once the input has been focused and left. |
| `data-valid` | Inside a FieldRoot: present when the field has been validated and passed. |

## Functions

From `<copy>/functions.js`:

```ts
// Puts a token where the caret is in a Token Input.
insertToken(element: HTMLElement, token: Token): void

// A Token Input's value as pieces of text and tokens.
parseTokens(text: string): (string | Token)[]

// The value for pieces of text and tokens.
formatTokens(content: (string | Token)[]): string

/** A piece of the text that is moved and deleted as one. */
type Token = {
  /** What kind it is, such as `mention` or `file`: letters, digits, `_` and `-`. */
  type: string;
  /** What it stands for in the app. */
  value: string;
  /** What people read. */
  label: string;
};
```
