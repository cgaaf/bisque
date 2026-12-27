# Styling

- Put a class on the part and style it from a stylesheet. A view's `<style>` is scoped to the elements that view
  writes, and a part's element belongs to the part, so a scoped rule doesn't reach it. Use a global stylesheet, or a class map at
  the top of the file, `styles = <style>.sheet { … }</style>`, and `class={styles.sheet}`.
- Use the platform's selector for state the browser holds; the library adds `data-*` only where none exists.

```css
.Dialog[open] {
} /* <dialog>, <details> */
.Popup:popover-open {
} /* anything with the popover attribute */
.Checkbox:checked {
} /* native inputs */
.Input:user-invalid {
}
.Dialog::backdrop {
}
.Panel::details-content {
}

.Item[data-highlighted] {
} /* state only the library knows */
.Popup[data-side="top"] {
}
.Trigger[data-popup-open] {
}
.Dialog[data-ending-style] {
}
.Form[data-submitting] {
}
```

- Native elements keep the browser's defaults: a `<dialog>` or popover has a border, padding, background and
  `overflow: auto`; a checkbox needs `appearance: none`; `<summary>` has a marker. Reset what you replace.
- An anchored popup's `side`, `align` and offsets become inline `position-area`, `position-try-fallbacks` and a
  margin. Override them from CSS or `style`, and use `anchor-size()` to match a trigger's width.
- What you pass is merged with what the part sets: classes are joined, inline styles merged with yours winning
  (object or string), and your event handler runs before the part's.

## Animation

- In: `@starting-style` on the open state (`.Dialog[open]`, `.Popup:popover-open`). No attribute or script.
- Out: Dialog, Alert Dialog, Drawer, Collapsible and Accordion close late. The element gets
  `data-ending-style`, its transitions and animations run, then it closes. Style the end state under that
  attribute. Collapsible panels expose `--collapsible-panel-height` and `-width`.
- Popovers can't close late. Transition `display` and `overlay` with `allow-discrete`: Chrome animates out,
  Firefox and Safari close at once. Nothing breaks either way.
- What the app adds, removes or reorders: put it directly in `MotionRoot` with `change={…}`, what it depends on. The
  others glide to their new places and the container's height goes along, for as long as the container's
  `transition: height 300ms ease` says. Style `[data-entering]` and `[data-ending-style]` of the children with
  `@keyframes`. Where a part holds the children itself (a list, a card), spread `motionRoot(change)` on it.
  A row of a table has no exit.
- `prefers-reduced-motion`: removing the animations is enough; the parts continue when there are none.
