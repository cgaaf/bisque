// The functions an app calls, beside the parts: import them from here, never from ./internal/. A bundler leaves out
// the ones it doesn't use. ./functions.d.rx is generated from this file and the declarations in ./internal/
// (`pnpm gen:dts`), and so is the agent skill's list of them, from the comments here (`pnpm gen:api`).

// Joins a part's props with the caller's, for an element of your own: classes and styles are joined, and of two
// handlers the caller's runs first.
export { mergeProps } from "./internal/props.js";
// In your handler for an event on a part, keeps the part's own handler from running, such as to hold a `StepperNext`.
export { preventDefaultBehavior } from "./internal/props.js";
// An id for this instance of a component, such as one an `aria-labelledby` names.
export { createId } from "./internal/props.js";

// Whether a component was given no children, for a default in their place.
export { isEmptyView } from "./internal/field.js";
// Writes a field's text, such as the last good value over a wrong one: a field shows its `value` again only when that
// changes.
export { setInputValue } from "./internal/field.js";
// For a component around a part that an app may give an answer that can fail (`checked={saved}`): the failure stays with
// the app's `errored` region, and the part gets `undefined`. `safe: SwitchProps = createSafeProps()`, then `guardProps`,
// then spread `safe` instead of the props.
export { createSafeProps } from "./internal/props.js";
// `_safe = guardProps(safe, props, ["checked"], [])`: the props to guard, and those of them you read with `latest`.
export { guardProps } from "./internal/props.js";

// The items that match a text, best first. Items are `{ key, label, keywords, disabled }`, and may have more. `filter` is
// "fuzzy" (the letters in order), "contains", "startsWith" or a function of the label and the text.
export { searchItems } from "./internal/search.js";
// A text in pieces, to put the ones that match in a `<mark>`.
export { matchParts } from "./internal/search.js";
// For `move` of `createListFocus`: the arrow keys go by where the items are on the screen, for a grid of them.
export { gridMove } from "./internal/primitives.js";

// A table's state and its rows: sorting, filters, groups, selection, pages.
export { createTable } from "./internal/table.js";
// Only the rows in view, for `<TableBody window={window}>`.
export { createTableWindow } from "./internal/table.js";
// Keyboard focus and copying by cell.
export { createTableCells } from "./internal/table.js";

// A grid whose cells hold any number of items, such as a month of events: what of it is in view, for
// `<ScheduleRoot schedule={schedule}>`.
export { createSchedule } from "./internal/schedule.js";
// The weeks of a month, each `{ key, weekNumber, days }`, and a day `{ date, key, outsideMonth, dayOfWeek }`: the rows of a
// calendar. `options` are `locale`, `firstDayOfWeek` and `fixedWeeks` (always six).
export { monthGrid } from "./internal/date.js";
// The names of the days of a week, in the order of `monthGrid`: `{ dayOfWeek, label, name }`.
export { weekdayNames } from "./internal/date.js";

// A list of ids with one moved to an index, counted without it: for a Sortable's buttons that move an item.
export { moveInOrder } from "./internal/sortable.js";

// Whether the chosen answers are the right ones, in any order: for the score of a quiz.
export { matchesAnswer } from "./internal/question.js";

// For `<ToastProvider toastManager={manager}>`, so that code outside of the components can show a toast.
export { createToastManager } from "./internal/toast.js";

// The part of an image that `onCropChange` gave, as a Blob. Call it in an action, inside `try`: an image from another
// origin without CORS headers can't be read.
export { cropImage } from "./internal/image-cropper.js";
// A URL that shows a file that was picked, revoked when the file changes.
export { createObjectUrl } from "./internal/file-upload.js";
// A size as text, such as "1.2 MB".
export { formatFileSize } from "./internal/file-upload.js";

// Today's date in a time zone (default: the system's).
export { today } from "./internal/date.js";
// A date from "2026-12-27", and undefined for text that isn't one.
export { parseDate } from "./internal/date.js";
// A time from "13:30", and undefined for text that isn't one.
export { parseTime } from "./internal/date.js";
// A date as the locale writes it.
export { formatDate } from "./internal/date.js";
// A time as the locale writes it.
export { formatTime } from "./internal/date.js";

// Whether a key press is a shortcut such as "mod+b", in an `onKeyDown`.
export { matchesShortcut } from "./internal/shortcut.js";
// The shortcuts in the page that have a description, for a list of them.
export { activeShortcuts } from "./internal/shortcut.js";

// Puts a token where the caret is in a Token Input.
export { insertToken } from "./internal/token-input.js";
// A Token Input's value as pieces of text and tokens.
export { parseTokens } from "./internal/token-input.js";
// The value for pieces of text and tokens.
export { formatTokens } from "./internal/token-input.js";
