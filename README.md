# Bisque

Headless, unstyled, accessible components for [ReactiveScript](https://reactivescript.dev/) (`.rx`), the
language from the Solid team that compiles to Solid 2.0, and for [SolidJS](#use-it-from-solidjs), with the component families, ARIA and keyboard
behaviour you would expect from a headless library.

Experimental, like ReactiveScript 0.4 itself: expect the API to change.

## What is different about it

- **Platform first.** Anything the latest Chrome, Firefox and Safari all do natively is left to the browser. A
  dialog is a `<dialog>`, popups are `popover` elements placed with CSS anchor positioning, disclosures are
  `<details>`, checkboxes are checkboxes. There is no portal, focus trap, dismissal layer or positioning engine
  in the library, and no Portal, Positioner or Backdrop parts.
- **No runtime dependencies** beyond ReactiveScript and Solid.
- **Written in `.rx`**, with the behaviour of most parts also exported as a function, so it can go on an element
  of your own.

## Components

Accordion, Alert Dialog, Autocomplete, Avatar, Button, Calendar, Carousel, Chart, Checkbox, Checkbox Group,
Collapsible, Color Picker, Combobox, Command, Context Menu, Conversation, Date Field, Date Picker, Date Range Picker,
Dialog, Drawer, Field, Fieldset, File Upload, Form, Image Cropper, Input, Listbox, Menu, Menubar, Meter, Motion,
Native Select, Navigation Menu, Number Field, OTP Field, Pagination, Password Input, Popover, Preview Card, Progress,
Prompt Input, Question, Radio, Rating, Schedule, Scroll Area, Segmented Control, Select, Separator, Slider, Sortable,
Splitter, Stepper, Switch, Table, Table of Contents, Tabs, Tags Input, Textarea, Time Field, Time Picker, Time Range
Picker, Timeline, Toast, Toggle, Toggle Group, Token Input, Toolbar, Tooltip, Trace, Tree, Trigger Menu, Waterfall.

For a widget that isn't one of these, `src/primitives/` has selection, keyboard focus in a list or a grid, and long
lists (rendering only the rows in view) as separate functions that work on your data. It also has keyboard shortcuts, stored
preferences, and helpers to search and load more from a server.

## Use

ReactiveScript 0.4 resolves an `.rx` import only by relative path, so the library is distributed as source that
is copied into the app. It isn't on npm yet, so install it from GitHub:

```bash
pnpm add github:cgaaf/bisque @reactivescript/runtime solid-js@2.0.4 @solidjs/web@2.0.4 @solidjs/signals@2.0.4
```

```bash
pnpm exec bisque copy src/bisque
```

Solid is held at 2.0.4: ReactiveScript 0.4.0 doesn't recognise the stores of Solid 2.0.5 and later, and an `effect`
over a list or an object then stops running. `@solidjs/signals` is named because `solid-js` would bring a newer one.

Run `pnpm exec bisque copy` again after updating to refresh the copy. It replaces only a folder that holds nothing
but files it wrote, and refuses one holding anything else, such as a file you added.

```rx
import { DialogRoot, DialogTrigger, DialogPopup, DialogTitle, DialogClose } from "./bisque/dialog/dialog.rx"

export component Example() {
  <DialogRoot>
    <DialogTrigger>Open</DialogTrigger>
    <DialogPopup class="Dialog">
      <DialogTitle>Hello</DialogTitle>
      <DialogClose>Close</DialogClose>
    </DialogPopup>
  </DialogRoot>
}
```

Import parts from their family's file, functions such as `mergeProps` from `bisque/functions.js` and types from
`bisque/types.rx`. Nothing in `bisque/internal` is for an app. `pnpm exec bisque check src/App.rx` compiles a file and
all it imports, in well under a second, and prints the compiler's errors.

Add `"exclude": ["**/*.d.rx"]` to the tsconfig that `rx-tsc` reads. Style parts with ordinary CSS: `[open]`,
`:popover-open`, `:checked`, `::backdrop`, `@starting-style`, and a `data-*` attribute where the platform has no
selector.

## Use it from SolidJS

Until ReactiveScript has the tools an app needs, the same components are there as plain SolidJS, in `solid/`: TSX that
needs only Solid (2.0.5 or later), imported from the package with nothing to copy.

```bash
pnpm add github:cgaaf/bisque solid-js @solidjs/web
```

```tsx
import { DialogRoot, DialogTrigger, DialogPopup } from "bisque-ui/solid/dialog/dialog";
import { createTable } from "bisque-ui/solid/functions";
```

The parts, their props and what they do are the same, so an app that moves to `.rx` later changes its import paths and
keeps its CSS. [The guide](skills/bisque-ui/guides/solidjs.md) has the rest.

`solid/` is generated from `src/` by `pnpm gen:solid`, and never edited. `pnpm check` fails when it is out of date, and
runs the library's tests on it too. `pnpm exec bisque solid <from> <to>` converts other `.rx`, which is how
[Glaze](https://github.com/cgaaf/glaze) makes its own.

## Agent skill

The package ships a `bisque-ui` [agent skill](https://agentskills.io): how to set the library up, style, animate,
compose and wire it to a server, plus a reference for every component's parts, props, data attributes and functions,
and for the primitives, generated from the source. pnpm links a dependency's skills into your agent directories (`.claude/skills`,
`.agents/skills`, `.cursor/skills`, …) once you allow it. With pnpm 12.11 or later, run

```bash
pnpm approve
```

and choose `bisque-ui (git)`. pnpm records the approval for that exact commit in `pnpm-workspace.yaml`, so it asks
again after you update. To approve the repository instead, so updates keep the skill, write the key yourself:

```yaml
permissions:
  bisque-ui@git+https://github.com/cgaaf/bisque.git:
    skills: true
```

pnpm links only into agent directories that already exist at the workspace root, unless it detects the agent
running it. With another package manager, copy `node_modules/bisque-ui/skills/bisque-ui` into your agent's skills
directory.

## Documentation

The docs site is in `docs/`: a page per component with live demos, their source and CSS, and an API reference
generated from the components' source.

```bash
pnpm docs
```

```bash
pnpm build:docs
```

## Browsers

The current releases of Chrome, Firefox and Safari. There are no fallbacks for older ones. `pnpm baseline`
reports, from the Baseline project's data, which platform features qualify.

## Not there yet

- Exit animations for popovers in Firefox and Safari, which can't keep a closing top-layer element on screen.
  Dialogs, drawers and disclosures animate out everywhere.
- Some features: detached triggers, Drawer snap points, NavigationMenu's shared morphing viewport,
  drag-to-select in menus.
- Server rendering is untested.
- The components are tested for roles, ARIA, focus and keyboard behaviour in three engines; they have not been
  audited with screen readers.

## Develop

```bash
pnpm check
```

runs formatting (oxfmt), lint (oxlint), both type checks (`rx-tsc` for `.rx`, `tsrs` for `.ts`), the jsdom
tests, the tests in Chromium, Firefox and WebKit, and the docs build. `CLAUDE.md` and
`.claude/skills/bisque-components` describe how the library is written.

## Licence

MIT
