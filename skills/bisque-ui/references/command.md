# Command

A search field over a list of actions, on its own or as a command palette.

Source after `bisque copy`: `<copy>/command/command.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { CommandRoot, CommandInput, CommandEmpty, CommandStatus, CommandList, CommandPage, CommandGroup, CommandGroupLabel, CommandItem, CommandShortcut, CommandSeparator } from "./bisque/command/command.rx"

<CommandRoot onAction={run}>
  <CommandInput aria-label="Search actions" />
  <CommandStatus />
  <CommandEmpty>No actions found.</CommandEmpty>
  <CommandList>
    <CommandPage>
      <CommandGroup>
        <CommandGroupLabel>File</CommandGroupLabel>
        <CommandItem value="new" shortcut="mod+j">New file <CommandShortcut /></CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandItem value="theme" page="themes">Change theme</CommandItem>
    </CommandPage>
    <CommandPage value="themes">
      <CommandItem value="dark">Dark</CommandItem>
    </CommandPage>
  </CommandList>
</CommandRoot>
```

## CommandRoot

Renders `<div>`. The command menu. It holds the search, the pages and which command is highlighted.

Props type: `CommandRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onAction` | `(value: string) => void` |  | Called with a command's value when it runs: by Enter, a press or its shortcut. A command that opens a page doesn't call it. |
| `query` | `string` |  | The text searched for. Pass it with `onQueryChange` to control it, for example to clear it when a palette closes. |
| `defaultQuery` | `string` | `""` | The text searched for at first. |
| `onQueryChange` | `(query: string) => void` |  | Called with the new text when someone types, clears it with <kbd>Escape</kbd>, or changes page. |
| `pages` | `string[]` |  | The pages that are open, the current one last. Empty on the first page. |
| `defaultPages` | `string[]` |  | The pages open at first. |
| `onPagesChange` | `(pages: string[]) => void` |  | Called with the pages when one opens, or <kbd>Backspace</kbd> or <kbd>Escape</kbd> goes back. |
| `onHighlightChange` | `(value: string \| undefined) => void` |  | Called with the value of the highlighted command, or `undefined` for none. |
| `filter` | `CommandFilter` | `"fuzzy"` | How the search narrows the commands. `"fuzzy"` finds the letters in order, `"contains"` and `"startsWith"` the text itself. A function returns whether a label matches, or a score, where 0 hides it and the highest is highlighted. `false` keeps all, for results a server has filtered. |
| `autoHighlight` | `boolean` | `true` | Whether the best match is highlighted, so that <kbd>Enter</kbd> runs it. |
| `loopFocus` | `boolean` | `true` | Whether the arrow keys go from the last command to the first. |
| `loading` | `boolean` | `false` | Commands are on their way: CommandEmpty stays empty and the list is `aria-busy`. |

| Data attribute | Meaning |
| --- | --- |
| `data-loading` | Present while `loading`. |

## CommandInput

Renders `<input>`. The search field: an `<input>` that keeps focus. Name it with `aria-label`; the list is named by it too.

Props type: `InputProps`

## CommandList

Renders `<div>`. Holds the commands. Give it a `max-height` and `overflow-y: auto`: the highlighted command is scrolled into view.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-loading` | Present while the root's `loading`. |

## CommandPage

Renders `<div>`. The commands of one page, for a menu with more than one.

Props type: `CommandPageProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The page's name, which a command's `page` opens. Leave it out for the first page. |

## CommandItem

Renders `<div>`. One command. <kbd>Enter</kbd> and its shortcut press it, so its `onClick` runs for them too, before `onAction`.

Props type: `CommandItemProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What `onAction` is called with. Unique in the menu. |
| `label` | `string` |  | The text to search, when it isn't the text shown. |
| `keywords` | `string[]` |  | More words that find the command. They aren't shown. |
| `page` | `string` |  | The page that the command opens, instead of calling `onAction`. |
| `shortcut` | `string` |  | A keyboard shortcut that runs the command while the menu is shown, such as `mod+p`. It works while a search or another page hides the command. See [Keyboard shortcuts](../../handbook/shortcuts/). |
| `pending` | `boolean` | `false` | The command's action is running. It can't be run again until that is over. |
| `disabled` | `boolean` | `false` | The command can't run, and the arrow keys skip it. |

| Data attribute | Meaning |
| --- | --- |
| `data-disabled` | Present when the command is disabled. |
| `data-highlighted` | Present on the command that <kbd>Enter</kbd> runs. |
| `data-pending` | Present while the command's action is running. |

## CommandShortcut

Renders `<kbd>`. Shows the keys of its command's `shortcut` as this platform writes them.

Props type: `KbdProps`

## CommandGroup

Renders `<div>`. Groups commands under a label. Hidden while none of them match.

Props type: `DivProps`

## CommandGroupLabel

Renders `<div>`. Names its group.

Props type: `DivProps`

## CommandSeparator

Renders `<div>`. A line between groups. Hidden during a search.

Props type: `DivProps`

## CommandEmpty

Renders `<div>`. Shows its content while no command matches, and has it announced. Place it beside the list, not in it.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-empty` | Present while no command matches. |

## CommandStatus

Renders `<div>`. A message about the list that screen readers announce, such as "Loading…".

Props type: `DivProps`
