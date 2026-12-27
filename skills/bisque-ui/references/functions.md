# Functions and primitives

They render nothing: see [custom widgets](../guides/custom-widgets.md). Bind every call that starts with `create` to a name in a component. Pass every argument: in `.rx`
none can be left out, so pass `undefined` or `{}` for what you don't need.

## `<copy>/functions.js`

```ts
// Joins a part's props with the caller's, for an element of your own: classes and styles are joined, and of two
// handlers the caller's runs first.
mergeProps(internal: any, external: any): any

// In your handler for an event on a part, keeps the part's own handler from running, such as to hold a `StepperNext`.
preventDefaultBehavior(event: Event): void

// An id for this instance of a component, such as one an `aria-labelledby` names.
createId(prefix: string): string

// For a component around a part that an app may give an answer that can fail (`checked={saved}`): the failure stays with
// the app's `errored` region, and the part gets `undefined`. `safe: SwitchProps = createSafeProps()`, then `guardProps`,
// then spread `safe` instead of the props.
createSafeProps(): any

// `_safe = guardProps(safe, props, ["checked"], [])`: the props to guard, and those of them you read with `latest`.
guardProps(safe: any, props: any, guarded: string[], ahead: string[])

// The items that match a text, best first. Items are `{ key, label, keywords, disabled }`, and may have more. `filter` is
// "fuzzy" (the letters in order), "contains", "startsWith" or a function of the label and the text.
searchItems(items: any[], query: string, filter: SearchFilter): any[]

// A text in pieces, to put the ones that match in a `<mark>`.
matchParts(text: string, query: string, filter: SearchFilter): MatchPart[]

// For `move` of `createListFocus`: the arrow keys go by where the items are on the screen, for a grid of them.
gridMove(event: KeyboardEvent, items: ListItem[], index: number, list: HTMLElement | undefined): number | undefined

// The weeks of a month, each `{ key, weekNumber, days }`, and a day `{ date, key, outsideMonth, dayOfWeek }`: the rows of a
// calendar. `options` are `locale`, `firstDayOfWeek` and `fixedWeeks` (always six).
monthGrid(month: Temporal.PlainYearMonth, options: MonthGridOptions | undefined): CalendarWeek[]

// The names of the days of a week, in the order of `monthGrid`: `{ dayOfWeek, label, name }`.
weekdayNames(locale: Locale, width: "narrow" | "short" | "long", firstDayOfWeek: number | undefined): WeekdayName[]

// Today's date in a time zone (default: the system's).
today(timeZone: string | undefined, calendar: string | undefined): Temporal.PlainDate

// A date from "2026-12-27", and undefined for text that isn't one.
parseDate(text: string | null | undefined, calendar: string | undefined): Temporal.PlainDate | undefined

// A time from "13:30", and undefined for text that isn't one.
parseTime(text: string | null | undefined): Temporal.PlainTime | undefined

// A date as the locale writes it.
formatDate(date: Temporal.PlainDate | undefined, locale: Locale, style: "full" | "long" | "medium" | "short" | undefined): string

// A time as the locale writes it.
formatTime(time: Temporal.PlainTime | undefined, locale: Locale, granularity: TimeGranularity | undefined, hourCycle: 12 | 24 | undefined): string

// Whether a key press is a shortcut such as "mod+b", in an `onKeyDown`.
matchesShortcut(event: KeyboardEvent, keys: string): boolean

// The shortcuts in the page that have a description, for a list of them.
activeShortcuts(): { keys: string; text: string; description: string }[]

type SearchFilter = TextFilter

/**
 * `fuzzy`: the letters in order, not necessarily together. A function returns whether it matches, or a score where 0
 * is no match. `false`: everything matches, for options a server has filtered.
 */
type TextFilter =
  | "fuzzy"
  | "contains"
  | "startsWith"
  | false
  | ((label: string, query: string) => boolean | number);

/** A piece of a text, and whether it is what was searched for. */
type MatchPart = { text: string; matched: boolean };

interface ListItem {
  key: string;
  label?: string;
  disabled?: boolean;
}

type PlainYearMonth = Temporal.PlainYearMonth;

type MonthGridOptions = {
  locale?: Locale;
  /** 1 (Monday) to 7 (Sunday), as `dayOfWeek` and `Intl.Locale#getWeekInfo` count. Default: the locale's. */
  firstDayOfWeek?: number | undefined;
  /** Always six rows (so the grid's height doesn't change from month to month). */
  fixedWeeks?: boolean | undefined;
};

type Locale = string | string[] | undefined;

/** One row of a month grid. `weekNumber` is the ISO week of the row's Thursday (the ISO week most of it is in). */
type CalendarWeek = { key: string; weekNumber: number; days: CalendarDay[] };

/** One cell of a month grid. `key` is the day's ISO string, stable across recomputation. */
type CalendarDay = { date: PlainDate; key: string; outsideMonth: boolean; dayOfWeek: number };

type PlainDate = Temporal.PlainDate;

type WeekdayName = { dayOfWeek: number; label: string; name: string };

type PlainDate = Temporal.PlainDate;

type PlainTime = Temporal.PlainTime;

type TimeGranularity = "hour" | "minute" | "second";
```

In a component's own reference:

- [field.md](field.md): `isEmptyView`, `setInputValue`
- [table.md](table.md): `createTable`, `createTableWindow`, `createTableCells`
- [schedule.md](schedule.md): `createSchedule`
- [sortable.md](sortable.md): `moveInOrder`
- [question.md](question.md): `matchesAnswer`
- [toast.md](toast.md): `createToastManager`
- [image-cropper.md](image-cropper.md): `cropImage`
- [file-upload.md](file-upload.md): `createObjectUrl`, `formatFileSize`
- [token-input.md](token-input.md): `insertToken`, `parseTokens`, `formatTokens`

## Example: icon picker

```rx
import { PopoverRoot, PopoverTrigger, PopoverPopup } from "./bisque/popover/popover.rx"
import { createListFocus, listFocusItem } from "./bisque/primitives/list-focus.rx"
import { searchItems, gridMove } from "./bisque/functions.js"

type Icon = { key: string; label: string; keywords: string[] }

export component HandbookIconPicker() {
  icons: Icon[] = [
    { key: "💡", label: "Lightbulb", keywords: ["idea"] },
    { key: "🚀", label: "Rocket", keywords: ["launch", "ship"] },
    { key: "🏠", label: "House", keywords: ["home"] },
    { key: "⭐", label: "Star", keywords: ["favorite"] },
    { key: "🔒", label: "Lock", keywords: ["private", "secure"] },
    { key: "🔔", label: "Bell", keywords: ["notification"] },
    { key: "📅", label: "Calendar", keywords: ["date"] },
    { key: "📎", label: "Paperclip", keywords: ["attachment"] },
    { key: "🎨", label: "Palette", keywords: ["color", "theme"] },
    { key: "🧭", label: "Compass", keywords: ["explore"] },
    { key: "🔥", label: "Fire", keywords: ["hot", "trending"] },
    { key: "🌙", label: "Moon", keywords: ["night", "dark"] },
    { key: "🎵", label: "Music", keywords: ["song"] },
    { key: "🧪", label: "Test tube", keywords: ["experiment", "lab"] },
    { key: "📦", label: "Package", keywords: ["box", "delivery"] },
    { key: "🏆", label: "Trophy", keywords: ["win", "prize"] },
  ]
  source open := false
  source query := ""
  source picked := "💡"
  shown: Icon[] = searchItems(icons, query, "fuzzy")
  focus = createListFocus(shown, { move: gridMove })
  action pick(icon: Icon) {
    picked := icon.key
    open := false
  }
  <div class="HandbookIconPicker">
    <PopoverRoot open={open} onOpenChange={(next) => { open := next }}>
      <PopoverTrigger class="Trigger" aria-label={`Icon: ${picked}`}>{picked}</PopoverTrigger>
      <PopoverPopup class="Popup" align="start" sideOffset={8} aria-label="Pick an icon" {...focus.list}>
        <input autofocus class="Search" aria-label="Search icons" placeholder="Search" value={query}
          onInput={(event) => { query := event.target.value }}
          onKeyDown={(event) => { if (event.key == "Enter" && shown.length > 0) { pick(shown[0]) } }} />
        <div class="Grid" role="group" aria-label="Icons">
          {for icon in shown {
            item = listFocusItem(focus, icon)
            <button {...item} type="button" class="Icon" aria-label={icon.label} aria-pressed={icon.key == picked ? "true" : "false"} onClick={() => { pick(icon) }}>{icon.key}</button>
          }}
        </div>
        <p class="Status" role="status">{shown.length == 0 ? "No icon found" : `${shown.length} icons`}</p>
      </PopoverPopup>
    </PopoverRoot>
  </div>
}
```

## Example: long list

```rx
import { createSelection, selectionItem, Selection } from "./bisque/primitives/selection.rx"
import { createListFocus, listFocusItem, ListFocus } from "./bisque/primitives/list-focus.rx"
import { createVirtualRows, virtualRow, VirtualRows, VirtualRow } from "./bisque/primitives/virtual-rows.rx"

component Row(props: { selection: Selection, focus: ListFocus, virtual: VirtualRows, row: VirtualRow }) {
  place = virtualRow(props.virtual, props.row)
  focusable = listFocusItem(props.focus, props.row.item)
  selectable = selectionItem(props.selection, props.row.item)
  <div class="Row" role="option" {...place} {...focusable} {...selectable}>{props.row.item.label}</div>
}

export component HandbookLongList() {
  // 10,000 orders; every seventh has shipped and can't be selected.
  orders = ",".repeat(9999).split(",").map((_, index) => ({ key: `${index}`, label: `#${10001 + index}`, disabled: index % 7 == 6 }))
  selection = createSelection(orders, { multiple: true })
  focus = createListFocus(orders, { onMove: selection.follow })
  virtual = createVirtualRows(orders, { rowHeight: 32, keep: focus.index })
  rows key key = virtual.rows
  <div class="HandbookLongList">
    <div class="List" role="listbox" aria-label="Orders" aria-multiselectable="true" {...virtual.scroller} {...focus.list}>
      <div role="presentation" {...virtual.content}>
        {for row in rows { <Row selection={selection} focus={focus} virtual={virtual} row={row} /> }}
      </div>
    </div>
    <p class="Status">{selection.value.length} of {virtual.count} selected</p>
  </div>
}
```

## `<copy>/primitives/list-focus.rx`

Keyboard focus in a list or a grid held as data: one Tab stop, the arrow keys, Home, End, PageUp, PageDown and
typeahead. For a widget that isn't in the catalogue.

Real focus moves from row to row. It works on the items, so a key reaches a row that isn't rendered yet
(./virtual-rows.rx, given `keep: focus.index`), and disabled items are skipped. When the active item goes away,
the one nearest to where it was takes over, and focus with it.

```ts
type ListMove = (event: KeyboardEvent, items: ListItem[], index: number, list: HTMLElement | undefined) => number | undefined

type ListFocusOptions = {
  // The item that is the Tab stop at first, such as the selected one. Default: the first enabled item.
  defaultActive?: string
  // Whether the arrow keys go round the ends. Default: false.
  loopFocus?: boolean
  // How the arrow keys, Home and End move. Default: up and down the list. `gridMove` of ../functions.js moves among
  // items that wrap into rows, by where they are on the screen. One of your own returns the index to move to, or
  // undefined for a key that isn't its own. `index` is -1 while focus is in a control beside the rows, such as a
  // search field, from which `gridMove` takes ArrowDown to the first of them. It isn't called for a control inside a row.
  move?: ListMove
  // Which items take over from the active one when it goes away, best first. Default: the nearest to where it was.
  successors?: (key: string) => string[]
  // Called when a key moved focus, with the item it moved to and the one it left. `selection.follow` fits here.
  onMove?: (event: KeyboardEvent, key: string, from: string | undefined) => void
}

type ListFocus = {
  // The item that is the list's Tab stop, and has focus while focus is in the list.
  active: string | undefined
  // Whether `key` is that item. Rows ask this, so that a change runs a few of them and not all.
  isActive: (key: string) => boolean
  // Its place in the list; -1 when no item is enabled.
  index: number
  // Makes an item the active one. Focus goes to it when focus is in the list.
  setActive: (key: string) => void
  // Spread on the element that holds the rows.
  list: PartProps
}

createListFocus(items: ListItem[], options: ListFocusOptions): ListFocus

// Spread on a row: its Tab stop, and what the list finds it by.
listFocusItem(focus: ListFocus, item: ListItem): PartProps
```

## `<copy>/primitives/loading.rx`

When to ask a server for a list: after a pause in typing, and when its end comes near. The asking itself, and
dropping an answer that is out of date, is the language's (`results = await search(settled)`).

```ts
type LoadMoreHandler = () => void

// `text`, once it hasn't changed for `delay` ms.
createDebounced(text: string, delay: number): string

// Spread the result on an element after the last row. `load` is called when it comes near the view, and again
// after each time `enabled` has been false: pass whether there is more and nothing is on its way.
createLoadMore(enabled: boolean, load: LoadMoreHandler): PartProps
```

## `<copy>/primitives/preference.rx`

A choice the browser remembers, such as a list or a grid, or a colour scheme: kept in localStorage, the same in
every component that asks for it and in the site's other tabs, and put on the page for CSS to follow.

```ts
type PreferenceOptions = {
  // Its name in localStorage.
  key: string
  // The values it can have. Anything else found in storage counts as `defaultValue`.
  values: string[]
  defaultValue: string
  // An attribute to keep on <html>, such as `data-theme`. Without one, put the value where you need it.
  attribute?: string
}

type Preference = {
  value: string
  set: (value: string) => void
}

createPreference(options: PreferenceOptions): Preference
```

## `<copy>/primitives/selection.rx`

Selection over a list held as data: which keys are selected, and the ways to change that. For a widget that isn't
in the catalogue. Where a Listbox fits, use it: it is this and more, with a form value.

It works on the items, not on their elements, so it holds for rows that aren't rendered (./virtual-rows.rx) and for
any element. A key that is selected stays selected when it leaves the list: a filter doesn't lose a selection.

```ts
type SelectionOptions = {
  // Whether more than one item can be selected. Default: false.
  multiple?: boolean
  // The selected keys, when the caller holds them.
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

type Selection = {
  value: string[]
  multiple: boolean
  // Whether `key` is selected. Rows ask this, so that a change runs a few of them and not all.
  has: (key: string) => boolean
  // Selects `key` alone.
  select: (key: string) => void
  // Adds or removes `key`; with single selection, selects it.
  toggle: (key: string) => void
  // Adds every enabled item from the last one selected or toggled to `key`.
  extendTo: (key: string) => void
  // Selects every enabled item, or clears them when all are selected.
  toggleAll: () => void
  clear: () => void
  // A press on the row of `key`: selects it, toggles it with multiple selection, extends with Shift.
  press: (event: MouseEvent, key: string) => void
  // The selection's keys, for a row's `onKeyDown`: Space, Enter, Shift+Space and Ctrl+A or Cmd+A.
  keyDown: (event: KeyboardEvent, key: string) => void
  // For `onMove` of ./list-focus.rx: Shift with a key that moves focus selects on the way.
  follow: (event: KeyboardEvent, key: string, from: string | undefined) => void
}

createSelection(items: ListItem[], options: SelectionOptions): Selection

// What says a row's selection to assistive technology and to styles, spread on the row.
selectionItem(selection: Selection, item: ListItem): PartProps
```

## `<copy>/primitives/shortcut.rx`

A keyboard shortcut for the page, or for one part of it, and its keys as text for the button that does the same.
For a key that belongs to one element, an `onKeyDown` there with `matchesShortcut` is enough.

```ts
type ShortcutOptions = {
  // Whether it runs while someone types in a field. `modifier`: only with Command, Control or Alt. Default: modifier.
  allowInInput?: boolean | "modifier"
  // Whether it runs again while the keys are held. Default: false.
  repeat?: boolean
  // It runs only while focus is in this element, and before the page's own shortcuts.
  within?: HTMLElement
  // What it belongs to, such as a panel: it rests while this isn't shown, and still runs in an open dialog that
  // holds it.
  owner?: HTMLElement
  // What it does, for `activeShortcuts`.
  description?: string
}

type ShortcutHandler = (event: KeyboardEvent) => void

type Shortcut = {
  // The keys as this platform writes them, `⇧⌘K` or `Ctrl+Shift+K`: show it in a <kbd>.
  text: string
  // For `aria-keyshortcuts` on the button that does the same.
  aria: string
}

// `keys` is "mod+shift+k", where `mod` is Command on Apple's platforms and Control elsewhere. "mod+shift+z mod+y"
// is two ways to press one shortcut. Bind the call to a name, also when the result isn't used.
createShortcut(keys: string | undefined, handler: ShortcutHandler, options: ShortcutOptions): Shortcut
```

## `<copy>/primitives/virtual-rows.rx`

A long list that renders only the rows in view, for rows that are all the same height.

Reach for `content-visibility: auto` first: it is one declaration, keeps every row in the document (so the
browser's find works) and is enough for hundreds of rows. This is for thousands, where creating the rows is what
takes the time and the memory. What it costs: find-in-page and select-all see only the rows in view, and browsers
stop at an element height of some 17 to 33 million pixels, about 500,000 rows of 32px.

```ts
type VirtualRowsOptions = {
  // The height of every row, in pixels.
  rowHeight: number
  // Rows rendered beyond each edge of the view. Default: 4.
  overscan?: number
  // The place of a row to render wherever the list is scrolled to: the one that has focus (`focus.index`).
  keep?: number
}

type VirtualRow = {
  key: string
  index: number
  // The item, as it is in the list.
  item: any
}

type VirtualRows = {
  // The rows to render, in order. Loop over a keyed equation of them: `rows key key = virtual.rows`.
  rows: VirtualRow[]
  count: number
  rowHeight: number
  // Scrolls just far enough to show a row whole.
  scrollTo: (index: number) => void
  // Spread on the element that scrolls. Give it a height and `overflow-y: auto`: without them every row is in view.
  scroller: PartProps
  // Spread on the element inside it that holds the rows: it is as tall as all of them.
  content: PartProps
}

createVirtualRows(items: ListItem[], options: VirtualRowsOptions): VirtualRows

// Spread on a row: where it goes, and its place in the whole list, which assistive technology can't count.
virtualRow(virtual: VirtualRows, row: VirtualRow): PartProps
```
