# Trigger Menu

Suggestions while someone writes: people after an @, commands after a slash.

Source after `bisque copy`: `<copy>/trigger-menu/trigger-menu.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { TriggerMenuRoot, TriggerMenuTextarea, TriggerMenuButton, TriggerMenuStatus, TriggerMenuPopup, TriggerMenuList, TriggerMenuGroup, TriggerMenuGroupLabel, TriggerMenuItem, TriggerMenuEmpty } from "./bisque/trigger-menu/trigger-menu.rx"

<TriggerMenuRoot triggers={[{ char: "@" }, { char: "/", boundary: "start" }]}>
  <TriggerMenuTextarea aria-label="Comment" />
  <TriggerMenuButton trigger="@">Mention</TriggerMenuButton>
  <TriggerMenuStatus />
  <TriggerMenuPopup>
    <TriggerMenuList trigger="@" aria-label="People">
      <TriggerMenuGroup>
        <TriggerMenuGroupLabel>Team</TriggerMenuGroupLabel>
        <TriggerMenuItem value="hollis">Hollis Grant</TriggerMenuItem>
      </TriggerMenuGroup>
    </TriggerMenuList>
    <TriggerMenuList trigger="/" aria-label="Commands">
      <TriggerMenuItem value="date" insert="27 December">date</TriggerMenuItem>
    </TriggerMenuList>
    <TriggerMenuEmpty>Nothing found.</TriggerMenuEmpty>
  </TriggerMenuPopup>
</TriggerMenuRoot>
```

## TriggerMenuRoot

Renders no element of its own. Holds the triggers and which suggestion is highlighted. Renders no element.

Props type: `TriggerMenuRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `triggers` (required) | `TriggerMenuTrigger[]` |  | What opens the menu. Each has a `char`, and may have a `boundary` (`word`, the default, `start` or `any`), `spaces`, a `maxLength` (50), a `filter` as on [Command](../command/) and the `type` of the token it inserts in a TokenInput (`mention`). |
| `onInsert` | `(value: string, char: string) => void` |  | Called with an item's value and the trigger once the item is in the text. |
| `onMatchChange` | `(match: TriggerMenuMatch \| undefined) => void` |  | Called with the trigger and what is typed after it as they change, and with `undefined` when the menu closes. Use it to ask a server. |
| `autoHighlight` | `boolean` | `true` | Whether the best match is highlighted, so that <kbd>Enter</kbd> or <kbd>Tab</kbd> inserts it. |
| `loopFocus` | `boolean` | `true` | Whether the arrow keys go from the last item to the first. |
| `loading` | `boolean` | `false` | Items are on their way: the popup stays open, TriggerMenuEmpty stays empty and the list is `aria-busy`. |

## TriggerMenuTextarea

Renders `<textarea>`. A [Textarea](../textarea/) that opens the menu, with the same props.

Props type: `TextareaComponentProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text. Pass it with `onValueChange` to control the textarea. |
| `defaultValue` | `string` |  | The text at first, when the textarea isn't controlled, and what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text on every input, and once when a form reset changes an uncontrolled textarea. |
| `submitShortcut` | `"enter" \| "mod+enter"` |  | Which keys submit the textarea's form: "enter", with Shift+Enter for a new line, or "mod+enter" (Command or Control with Enter), with Enter for a new line. Without it Enter always starts a new line. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-popup-open` | Present while the popup shows. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## TriggerMenuInput

Renders `<input>`. An [Input](../input/) that opens the menu, with the same props. It is a combobox.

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
| `data-popup-open` | Present while the popup shows. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## TriggerMenuTokenInput

Renders `<div>`. A [Token Input](../token-input/) that opens the menu, with the same props. An item inserts a token.

Props type: `TokenInputProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text, with its tokens written as `[@label](type:value)`. |
| `defaultValue` | `string` |  | The text at first, when the input isn't controlled, and what a form reset puts back. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text after each edit, and once when a form reset changes an uncontrolled input. |
| `placeholder` | `string` |  | Shown while it is empty: with `[data-empty]::before { content: attr(aria-placeholder) }`. |
| `name` | `string` |  | The name the text is submitted under. Default: its field's. |
| `required` | `boolean` |  | Whether the form needs a text. |
| `disabled` | `boolean` |  | Whether it can be focused, changed and submitted. |
| `readOnly` | `boolean` |  | Whether it can only be read. It can still be focused, and is submitted. |
| `submitShortcut` | `"enter" \| "mod+enter"` |  | Which keys submit its form, as on Textarea. |

| Data attribute | Meaning |
| --- | --- |
| `data-dirty` | Present once the field's value has changed. |
| `data-disabled` | Present when the part is disabled. |
| `data-empty` |  |
| `data-filled` | Present when the field has a value. |
| `data-focused` | Present while the field has focus. |
| `data-invalid` | Present when the field is invalid. |
| `data-popup-open` | Present while the popup shows. |
| `data-readonly` | Present when the field is read-only. |
| `data-touched` | Present once the field has been focused and left. |
| `data-valid` | Present when the field is valid. |

## TriggerMenuPopup

Renders `<div>`. The popup, a native `popover` at the trigger. Give it a `max-height` and `overflow-y: auto`: the highlighted item is scrolled into view.

Props type: `TriggerMenuPopupProps`

| Data attribute | Meaning |
| --- | --- |
| `data-side` | The side of the text the popup is on. |

## TriggerMenuList

Renders `<div>`. The items of one trigger. Name it with `aria-label`.

Props type: `TriggerMenuListProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `string` |  | Which trigger it is for. Leave it out when there is one. |

| Data attribute | Meaning |
| --- | --- |
| `data-loading` | Present while the root's `loading`. |

## TriggerMenuItem

Renders `<div>`. One suggestion. <kbd>Enter</kbd> and <kbd>Tab</kbd> press it, so its `onClick` runs for them too, before the text changes.

Props type: `TriggerMenuItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What `onInsert` is called with. Unique in its list. |
| `label` | `string` |  | The text to search and insert, when it isn't the text shown. |
| `keywords` | `string[]` |  | More words that find it. They aren't shown. |
| `insert` | `string` |  | The text to insert, instead of the trigger, the label and a space. Empty, it only takes the trigger away. |
| `disabled` | `boolean` | `false` | The item can't be chosen, and the arrow keys skip it. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the item is disabled. |
| `data-highlighted` | Present on the item that <kbd>Enter</kbd> inserts. |

## TriggerMenuGroup

Renders `<div>`. Groups items under a label. Hidden while none of them match.

Props type: `DivProps`

## TriggerMenuGroupLabel

Renders `<div>`. Names its group.

Props type: `DivProps`

## TriggerMenuEmpty

Renders `<div>`. Shows its content while no item matches, and keeps the popup open for it. Place it beside the lists, not in one.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-empty` | Present while no item matches. |

## TriggerMenuStatus

Renders `<div>`. What screen readers hear while the popup shows, such as how many suggestions there are. Place it beside the field, not in the popup.

Props type: `DivProps`

## TriggerMenuButton

Renders `<button>`. A button that types a trigger at the caret, which opens its menu.

Props type: `TriggerMenuButtonProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` (required) | `string` |  | The trigger it types. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `TriggerMenuContext` is `use triggerMenu`.
- `triggerMenuField(c: TriggerMenuContext, combobox: boolean)`: For the field that is written in. A text keeps its `textbox` role: only in a single line is it a combobox.
