# Composition

## A component around a part

To give a part your defaults, write a component that renders it and passes the rest of its props on. Render
`children`: a self-closing part with a spread passes none.

```rx
import { DialogPopup } from "./bisque/dialog/dialog.rx"
import { DialogElementProps } from "./bisque/types.rx"

export component Sheet({ children, ...rest }: DialogElementProps) {
  <DialogPopup {...rest} class={["Sheet", rest.class]}>{children}</DialogPopup>
}
```

The family's reference names each part's props type. For one it writes in place, use `Parameters<typeof SelectItemIndicator>[0]`.

## A part on an element of your own

What a part spreads on its element is often a function too, named like the part in camelCase: `PopoverClose` and
`popoverClose`. "On an element of your own" at the end of a family's reference lists the ones there are, with
their arguments, the contexts to read for them, and the file to import each from. Not every part has one: wrap a part
that doesn't.

```rx
import { popover, popoverClose } from "./bisque/popover/popover.rx"
import { mergeProps } from "./bisque/functions.js"
import { AnchorProps } from "./bisque/types.rx"

component CloseLink({ children, ...rest }: AnchorProps) {
  c = use popover
  own = popoverClose(c)
  merged = mergeProps(own, rest)
  <a {...merged} role="button" tabindex="0">{children}</a>
}
```

- Bind the function's result to a name before you pass it on.
- It gives behavior, not the element's own meaning: add `role` and `tabindex` when you swap a button for something else.
- Some work on one element only, because the browser's feature does: `popovertarget` needs a `<button>`, and a
  disclosure's trigger must be the `<summary>` of its `<details>`. The reference says what each part renders.

## A context of your own

Write `provide`, and the markup that follows it, inside `{if true { … }}`. ReactiveScript 0.4 otherwise lets the
component's later siblings see the context too, in a production build only.

```rx
context density: "compact" | "roomy" = "roomy"

component Compact(props: { children?: View }) {
  {if true {
    provide density = "compact"
    {props.children}
  }}
}
```
