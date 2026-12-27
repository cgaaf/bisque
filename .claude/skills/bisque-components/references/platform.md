# Platform first: what the browser does, and what is left for the library

The rule: a feature shipped in the latest Chrome, Firefox and Safari is used natively, with no JavaScript
standing in for it. `pnpm baseline` reports which features qualify (`pnpm baseline <web-features-id>` for any
other). The lists below were true for Chrome 159, Firefox 162 and Safari 27.3; re-run the command before relying
on the "not yet" list, because features move off it with each release.

## Use natively

| Need                                                               | Use                                                                                                                      | So the library does not                                                |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Modal layer, focus containment, Escape, focus return, backdrop     | `<dialog>` with `showModal()`, the `cancel` event, `::backdrop`, `requestClose()`                                        | portal, trap focus, track a dismissal stack, render a backdrop element |
| Non-modal layer, light dismiss, Escape, nesting                    | `popover="auto"` (`"manual"` where the part decides when to close), `showPopover({ source })`, `beforetoggle` / `toggle` | portal, listen for outside presses, manage z-index                     |
| Placing a popup against its trigger, flipping at the viewport edge | CSS anchor positioning: the implicit anchor from the invoker, `position-area`, `position-try-fallbacks`, `anchor-size()` | measure, compute positions, depend on a positioning library            |
| Trigger opens or closes its target                                 | `popovertarget`, `command` / `commandfor`                                                                                | attach click handlers for it                                           |
| Disclosure                                                         | `<details>`, `<summary>`, the `toggle` event                                                                             | hold open state the browser already holds, hide content itself         |
| Entry animation                                                    | `@starting-style` in the consumer's CSS                                                                                  | set a starting-style attribute for a frame                             |
| Checked, selected and invalid state                                | native `<input>` (`appearance: none`), `:checked`, `:indeterminate`, `:user-invalid`, `:has()`                           | mirror a hidden input, track touched state for styling                 |
| Radio group keyboard behaviour                                     | native radios sharing a `name`                                                                                           | add roving focus                                                       |
| Making the page behind inert                                       | the top layer, `inert`                                                                                                   | toggle `aria-hidden` on siblings                                       |
| Scrollbar colour and thickness                                     | `scrollbar-color`, `scrollbar-width`                                                                                     | need ScrollArea for that                                               |
| Pages of slides                                                    | CSS scroll snap, `scrollIntoView`, `scrollend`, scroll-driven animations                                                 | follow pointers, animate offsets, track a page on its own (Carousel)   |
| Inputs inside a control that a form must not see                   | `form=""`: no form owner, so not validated, submitted or reset; a `<fieldset>` still disables it                         | keep names off them, stop their events (Color Picker)                  |
| Reading any CSS color                                              | the computed style of `color(from <text> srgb r g b / alpha)`                                                            | parse color syntax                                                     |
| A text with tokens in it                                           | `contenteditable="plaintext-only"`, with each token `contenteditable="false"`                                            | write an editor (Token Input)                                          |
| Laying out from a container's size                                 | `container-type: size` and `cqw`/`cqh` in a custom property, which each part inside resolves                             | observe sizes (Image Cropper)                                          |

## Shipped, and not used

- **View Transitions** for what moves within a page (Motion). A document has one at a time: a second one skips the first to
  its end. While one runs, a press lands on its pictures. Motion measures before and after a change and lets the browser
  animate `translate`, so it can be interrupted and the page stays live.

## Not shipped in all three yet: the library still does these

- **Exit animation of a top-layer element.** Firefox does not transition `display` and only Chrome has
  `overlay`, so a closing dialog or popover leaves the top layer at once. A `<dialog>` can be closed late,
  because every way of closing it can be intercepted: it gets `data-ending-style`, its animations run, then it
  closes. A popover can't: a press outside closes it immediately and can't be delayed, so its exit is left to
  CSS and only animates where the engine can.
- **Animating to `auto` height** (`interpolate-size`: Chrome only). A disclosure panel's measured size is still
  written to a CSS variable.
- **An exit animation in a one-open group.** `<details name>` closes the open sibling the moment another opens,
  before its exit animation can start (only Chrome can keep closed `::details-content` visible for a
  transition), so it snapped shut and the items below jumped. Accordion items don't share a `name`: the root
  closes the other item, which animates out. Find-in-page still opens an item, and the root closes the rest.
- **Hover-triggered popups** (`interestfor`: Chrome only). Tooltip and PreviewCard use `popover="manual"` with the
  library's hover-intent logic, and since a manual popover gets no Escape or light dismiss from the browser, the
  library closes those two itself. `popover="hint"` is in all three and would do that, but a press on the trigger
  closes it too: a tooltip with `closeOnClick={false}` couldn't stay open, and a press on a card's link would close it.
- **Closing a dialog on a press outside, and a non-modal one on Escape.** `<dialog closedby>` is in all three since
  Safari 27.3, and was tried: it closes a dialog opened during a press as the button is released, ignores a press on
  a modal's backdrop while a non-modal dialog is open inside it, sends Escape to the last opened dialog instead of the
  one with focus, and Chrome doesn't let a second Escape be refused. Detected from a click on the dialog's own
  backdrop area, and a `keydown` inside it.
- **A popup opened from something other than a button.** Only a `popovertarget` button is exempt from light
  dismiss; an element passed as `showPopover({ source })` is not, so a press on a combobox's input would close
  an `auto` popup. Combobox and Autocomplete use `popover="manual"` and close themselves.
- **Roving focus** (`focusgroup`: Chrome only). Menu, Tabs, Toolbar and ToggleGroup keep `createRovingFocus`.
- **Following a carousel's pages in CSS** (`::scroll-marker`, `::scroll-button`, `scrollsnapchange`: Chrome only).
  Carousel reads the page from the scroll position.
- **Picking a color from the screen** (`EyeDropper`: Chrome and Edge on a computer only). The Color Picker's part hides
  itself elsewhere.
- **Styleable `<select>`** (`appearance: base-select`: not in Firefox). Select stays a custom listbox.
- **Knowing which fallback position was used.** There is no shipped way to read it, so `createPlacement`
  (`native.*`) reads it back from the layout while a popup is open: the popup is on the side whose anchor edge
  it lies wholly beyond. That gives the popup its `data-side` and the Arrow part its place.
- **Placing an arrow in CSS.** `anchor()` on an element inside a popover resolves to `0px` in Chromium and
  Firefox and to viewport coordinates in WebKit, so the arrow's offset comes from the same measurement.
- **Opening a popover during a press.** A release (the primary button in all three, the right button in Firefox
  and WebKit) light-dismisses a popover that was shown during its own press. ContextMenu opens after the
  release, in a later task.
- **Animating a `<details>` closed.** Its content is hidden the moment it closes; only Chrome can keep it
  visible (`content-visibility` with `allow-discrete` on `::details-content`). `createDisclosure` closes late
  instead: the panel gets `data-ending-style` and the element closes when its animations end. An accordion item
  that the browser closes because a sibling with the same `name` opened closes at once.
- **Animating a `<details>` open** needs two CSS rules: Chrome animates only through `@starting-style`, WebKit
  only through a plain transition from a `details:not([open])` rule. Firefox does either.
- **A popover above a modal dialog.** One shown before `showModal()` is painted under the backdrop; hiding and
  showing it again raises it (`createToastLayer`). It is still inert: toasts can't be pressed under a modal.
- **Returning focus from a nested popover.** After Escape closes a nested popover, no engine puts focus back on
  the item that opened it. Menu does.
- **Temporal in Safari before 27.3.** The date and time parts use the global `Temporal`: values are
  `Temporal.PlainDate` / `PlainTime` / `PlainYearMonth`, and `src/internal/date.*` is the shared core. `src/` never
  imports a polyfill; an app for older versions loads one (`temporal-polyfill/global`, or `/full/global` for non-ISO
  calendars). `src/internal/impl/date.test.ts` runs the core on the polyfill as well as on Node's own Temporal. `Intl.Locale#getWeekInfo` is in all three and gives
  the first day of the week. `src/internal/date.d.rx` says how `.rx` must hold a Temporal value: never as a
  source's seed.

Always the library's: ARIA roles and relationships the elements don't imply, typeahead, `aria-activedescendant`
lists, multi-thumb sliders, number parsing, toast queues and timers, and Field's label/description/error wiring.

## What follows for a component's design

- **The browser holds the state; the component mirrors it.** A popover closes itself on light dismiss. Read
  `open` back from `toggle` / `beforetoggle`, call `onOpenChange` from there, and make a controlled `open` prop
  an effect that calls `showPopover()` / `hidePopover()` to match.
- **Content stays in the document.** Closed means not displayed, not unmounted. There are no Portal parts and no
  `keepMounted`. A popup's content is first rendered when it opens (`createOpened`): read `props.children` only inside
  `{if mounted { … }}`, since destructuring `children` builds it at once, and pass `{...props}` on in a wrapper. Until
  then it has no `position-area` either, which costs a style pass per element even on a closed popup. Select is the
  exception: its items name the value and answer typeahead on the closed trigger.
- **Style hooks are native first**: `[open]`, `:popover-open`, `:checked`, `::backdrop`, `::details-content`.
  Add a `data-*` attribute only for state that has no selector (`data-highlighted`, `data-ending-style`).
- **Fewer parts than Base UI.** A Positioner exists there because JavaScript positions a wrapper; here the popup
  is the positioned element. Parts that only existed to carry behaviour the platform now has are dropped.
- **A trigger that toggles its own popup still carries `popovertarget`**, and prevents its click. The attribute
  is what exempts it from light dismiss; a prevented click doesn't toggle. Nested popovers work as the platform
  defines: a child declared inside its parent, opened with `source`, stays open with it and closes first.
- **Don't write to an element's inline style from a primitive.** Solid rewrites the whole `style` attribute when
  a part's props recompute, and the write is lost. Put the declaration in the part's props.
- **A `<summary>` is the first child of its `<details>`**, so nothing wraps a trigger: Accordion has no Header
  part, and a heading goes inside the trigger. The content of a closed `<details>` is still laid out, so its
  size can be measured before it opens.
- **`::backdrop` inherits its dialog's custom properties** in all three engines, so a Backdrop part isn't needed
  to drive it from state (Drawer's swipe progress).
- **Firefox doesn't animate from one anchor to another.** A transition on `anchor()` insets runs in Chrome and Safari;
  in Firefox the Segmented Control's indicator jumps (bugzilla 1924226).
- **Marking matched text.** `CSS.highlights` and `::highlight(bisque-match)` colour ranges without an element around
  them: `internal/option-list` does it for the options of a search. WebKit
  paints none on text with `user-select: none`.
- **Which modal is on top** can't be asked. `internal/shortcut` counts `toggle` events.
- **Autofill sends key events that are plain `Event`s**, without `key` or `getModifierState`.
- **Tests run in real browsers.** jsdom implements none of `showModal()`, `popover` or anchor positioning.
