# Button

A button that can stay focusable while disabled, or be another element.

Source after `bisque copy`: `<copy>/button/button.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { Button } from "./bisque/button/button.rx"

<Button />
```

## Button

Renders `<button>`. A native `<button>` with `type="button"` by default. While disabled your own click, pointer-down, mouse-down and key handlers don't run. For another element, spread the `button` props function on it.

Props type: `ButtonRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Whether the button is disabled. It gets the native `disabled` attribute, or `aria-disabled` with `focusableWhenDisabled`. `disabled={pending? value}` disables it while a request is out. A natively disabled button that had focus takes it back when it is enabled again, if focus hasn't moved elsewhere. |
| `focusableWhenDisabled` | `boolean` | `false` | Whether a disabled button stays focusable and keeps its place in the Tab order. It is then disabled with `aria-disabled="true"` and ignores presses, Enter and Space. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present while the button is disabled, whether through `disabled` or `aria-disabled`. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `button(o: ButtonOptions)`: Button behaviour for the element that plays one. The consumer's activation handlers must be dropped while it is disabled: `mergeProps(button(o), gateButtonHandlers(rest, disabled))`.
- `gateButtonHandlers(external: any, disabled: boolean)`: The consumer's props without the handlers that activate a button (click, mouse and pointer down, key down and up) while `disabled`. Others, such as `onFocus` and `onMouseEnter`, still run: a disabled button that stays focusable can still show a tooltip.

```ts
type ButtonOptions = {
  disabled?: boolean
  // Keep the button in the Tab order while disabled, so it can still be found and announced. Default: false.
  focusableWhenDisabled?: boolean
  // Whether the element is a native <button>. Pass false to make a <span>, <div> or <a> act as one: it gets
  // `role="button"`, a tab stop, and Enter and Space activation. Default: true.
  native?: boolean
  // Whether the element is an item of a roving-focus list (toolbar, toggle group), whose `tabindex` the list
  // manages. Default: false.
  composite?: boolean
}
```
