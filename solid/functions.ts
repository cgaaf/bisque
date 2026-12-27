// Generated from src/functions.js: change that.

// Joins a part's props with the caller's, for an element of your own: classes and styles are joined, and of two
// handlers the caller's runs first.
export { mergeProps } from "../src/internal/impl/props.ts";
// In your handler for an event on a part, keeps the part's own handler from running, such as to hold a `StepperNext`.
export { preventDefaultBehavior } from "../src/internal/impl/props.ts";
// An id for this instance of a component, such as one an `aria-labelledby` names.
export { createId } from "../src/internal/impl/props.ts";

// Whether a component was given no children, for a default in their place.
export { isEmptyView } from "../src/internal/impl/field.ts";
// Writes a field's text, such as the last good value over a wrong one: a field shows its `value` again only when that
// changes.
export { setInputValue } from "../src/internal/impl/field.ts";
// For a component around a part that an app may give an answer that can fail (`checked={saved}`): the failure stays with
// the app's `errored` region, and the part gets `undefined`. `safe: SwitchProps = createSafeProps()`, then `guardProps`,
// then spread `safe` instead of the props.
export { createSafeProps } from "../src/internal/impl/props.ts";
// `_safe = guardProps(safe, props, ["checked"], [])`: the props to guard, and those of them you read with `latest`.
export { guardProps } from "../src/internal/impl/props.ts";

// The items that match a text, best first. Items are `{ key, label, keywords, disabled }`, and may have more. `filter` is
// "fuzzy" (the letters in order), "contains", "startsWith" or a function of the label and the text.
export { searchItems } from "../src/internal/impl/search.ts";
// A text in pieces, to put the ones that match in a `<mark>`.
export { matchParts } from "../src/internal/impl/search.ts";
// For `move` of `createListFocus`: the arrow keys go by where the items are on the screen, for a grid of them.
export { gridMove } from "../src/internal/impl/primitives.ts";

// A table's state and its rows: sorting, filters, groups, selection, pages.
export { createTable } from "./internal/table.ts";
// Only the rows in view, for `<TableBody window={window}>`.
export { createTableWindow } from "./internal/table.ts";
// Keyboard focus and copying by cell.
export { createTableCells } from "./internal/table.ts";

// A grid whose cells hold any number of items, such as a month of events: what of it is in view, for
// `<ScheduleRoot schedule={schedule}>`.
export { createSchedule } from "../src/internal/impl/schedule.ts";
// The weeks of a month, each `{ key, weekNumber, days }`, and a day `{ date, key, outsideMonth, dayOfWeek }`: the rows of a
// calendar. `options` are `locale`, `firstDayOfWeek` and `fixedWeeks` (always six).
export { monthGrid } from "../src/internal/impl/date.ts";
// The names of the days of a week, in the order of `monthGrid`: `{ dayOfWeek, label, name }`.
export { weekdayNames } from "../src/internal/impl/date.ts";

// A list of ids with one moved to an index, counted without it: for a Sortable's buttons that move an item.
export { moveInOrder } from "../src/internal/impl/sortable.ts";

// Whether the chosen answers are the right ones, in any order: for the score of a quiz.
export { matchesAnswer } from "../src/internal/impl/question.ts";

// For `<ToastProvider toastManager={manager}>`, so that code outside of the components can show a toast.
export { createToastManager } from "../src/internal/impl/toast.ts";

// The part of an image that `onCropChange` gave, as a Blob. Call it in an action, inside `try`: an image from another
// origin without CORS headers can't be read.
export { cropImage } from "../src/internal/impl/image-cropper.ts";
// A URL that shows a file that was picked, revoked when the file changes.
export { createObjectUrl } from "../src/internal/impl/file-upload.ts";
// A size as text, such as "1.2 MB".
export { formatFileSize } from "../src/internal/impl/file-upload.ts";

// Today's date in a time zone (default: the system's).
export { today } from "../src/internal/impl/date.ts";
// A date from "2026-12-27", and undefined for text that isn't one.
export { parseDate } from "../src/internal/impl/date.ts";
// A time from "13:30", and undefined for text that isn't one.
export { parseTime } from "../src/internal/impl/date.ts";
// A date as the locale writes it.
export { formatDate } from "../src/internal/impl/date.ts";
// A time as the locale writes it.
export { formatTime } from "../src/internal/impl/date.ts";

// Whether a key press is a shortcut such as "mod+b", in an `onKeyDown`.
export { matchesShortcut } from "../src/internal/impl/shortcut.ts";
// The shortcuts in the page that have a description, for a list of them.
export { activeShortcuts } from "../src/internal/impl/shortcut.ts";

// Puts a token where the caret is in a Token Input.
export { insertToken } from "../src/internal/impl/token-input.ts";
// A Token Input's value as pieces of text and tokens.
export { parseTokens } from "../src/internal/impl/token-input.ts";
// The value for pieces of text and tokens.
export { formatTokens } from "../src/internal/impl/token-input.ts";

export type * from "../src/functions.js";
