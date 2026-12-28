# Prompt Input

What a person writes to an assistant: a field that grows, and one button that sends and then stops the reply.

Source after `bisque copy`: `<copy>/prompt-input/prompt-input.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { PromptInputRoot, PromptInputField, PromptInputSend } from "./bisque/prompt-input/prompt-input.rx"

<PromptInputRoot replying={replying} onSend={(text) => ask(text)} onStop={stop}>
  <PromptInputField aria-label="Message" />
  <PromptInputSend>{replying ? "Stop" : "Send"}</PromptInputSend>
</PromptInputRoot>
```

## PromptInputRoot

Renders `<form>`. The form. It holds the text, sends it, and puts it back if that fails.

Props type: `PromptInputRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text. Pass it with `onValueChange` to control it. |
| `defaultValue` | `string` | `""` | The text at first, when it isn't controlled. |
| `onValueChange` | `(value: string) => void` |  | Called with the text when it changes, also when it is sent and the field is emptied. |
| `onSend` | `(text: string) => void \| Promise<void>` |  | Called with the text, without space around it, when a person sends it. Return a promise, or be an action that awaits, and nothing more can be sent until it ends. If it rejects, the text is back in the field, before what was typed since. |
| `onSendError` | `(error: unknown) => void` |  | Called when `onSend` throws or its promise rejects. Without it the failure is reported to the page as an uncaught error. |
| `replying` | `boolean` | `false` | A reply is being written. The next text can be typed, and is sent once this is false. |
| `onStop` | `() => void` |  | Stops the reply. With it the button is a stop button while `replying`. |
| `disabled` | `boolean` | `false` | Nothing can be typed or sent. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when it is disabled. |
| `data-replying` | Present while a reply is written. |
| `data-sending` | Present while the text is on its way. |

## PromptInputField

Renders `<textarea>`. The text, a Textarea. Enter sends it and Shift+Enter starts a new line; on a touch screen Enter starts a new line. `field-sizing: content` makes it as high as its text.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  |  |
| `defaultValue` | `string` |  | The text at first, when the textarea isn't controlled, and what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  |  |
| `submitShortcut` | `"enter" \| "mod+enter"` |  | Which keys submit the textarea's form: "enter", with Shift+Enter for a new line, or "mod+enter" (Command or Control with Enter), with Enter for a new line. Without it Enter always starts a new line. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## PromptInputSend

Renders `<button>`. Sends the text, and stops the reply while one is written. Name it for each. It keeps the focus when there is nothing to send: it has `aria-disabled`, not `disabled`.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while a press does nothing: there is no text, the last one is on its way, or a reply can't be stopped. |
| `data-replying` | Present while it stops the reply. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `PromptInputContext` is `use promptInput`.
- `promptInputSend(c: PromptInputContext)`: Spread on a <button> in the form.
