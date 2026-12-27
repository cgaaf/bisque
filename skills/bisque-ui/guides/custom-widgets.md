# A widget that isn't a family

Look in [components.md](../references/components.md) once more first: a Listbox, Tree, Command or Toolbar with your own
markup inside is less to get right. For the rest, take the pieces you need. None depends on another.

| It needs                                                    | Use                                                |
| ----------------------------------------------------------- | -------------------------------------------------- |
| to open over the page, close on Escape or a press outside   | the Popover or Dialog parts                        |
| arrow keys, typeahead and one Tab stop among items          | `createListFocus`, and `move: gridMove` for a grid |
| one or many selected items                                  | `createSelection`                                  |
| thousands of rows                                           | `createVirtualRows`                                |
| to filter items by what someone types                       | `searchItems`, and `matchParts` to mark the match  |
| a key that works anywhere on the page                       | `createShortcut`                                   |
| to remember a choice                                        | `createPreference`                                 |
| to wait for a pause in typing, or load more at a list's end | `createDebounced`, `createLoadMore`                |
| to drag things into order, or resize panes                  | the Sortable or Splitter parts                     |
| to tell a screen reader what changed                        | `role="status"` on the text that says it           |

[functions.md](../references/functions.md) has each one's arguments and options, and two whole widgets made of them.

- Items are data: `{ key, label, disabled }[]`, with anything else you like on them. So a key reaches, and a range
  selects, a row that isn't rendered.
- Bind every `create…` call to a name in the component, and spread what it returns: `{...focus.list}` on the element
  around the rows, `{...item}` on each, from `item = listFocusItem(focus, icon)`.
- Put `autofocus` on the field or the item that should have focus when the popup opens.
- Roles and names are yours: `role="listbox"` with `role="option"` rows, or buttons in a `role="group"`, each group with
  an `aria-label`.
- With `createVirtualRows` the scroller needs a height and `overflow-y: auto`, every row the same `rowHeight`, and
  `keep: focus.index`, or scrolling removes the row that has focus.
