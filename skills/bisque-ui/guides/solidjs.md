# The SolidJS version

Every component is also there as plain SolidJS, for an app written in `.tsx`. It is generated from the `.rx`, so it has the
same parts, props, attributes and behavior, and the [references](../references/components.md) are for both. It needs no
ReactiveScript, and nothing is copied into the app.

```bash
pnpm add github:cgaaf/bisque solid-js @solidjs/web
```

- Solid 2.0.5 or later. On 2.0.4 the date and time pickers miss updates.
- The app compiles it, with `solid()` from `@solidjs/vite-plugin`.
- Import from `bisque-ui/solid`, by the path the references give, without its ending:

| In `.rx`                         | In `.tsx`                            |
| -------------------------------- | ------------------------------------ |
| `./bisque/dialog/dialog.rx`      | `bisque-ui/solid/dialog/dialog`      |
| `./bisque/functions.js`          | `bisque-ui/solid/functions`          |
| `./bisque/types.rx`              | `bisque-ui/solid/types`              |
| `./bisque/primitives/loading.rx` | `bisque-ui/solid/primitives/loading` |

```tsx
import { createSignal } from "solid-js";
import {
  DialogRoot,
  DialogTrigger,
  DialogPopup,
  DialogTitle,
  DialogClose,
} from "bisque-ui/solid/dialog/dialog";

export function DeleteProject() {
  const [open, setOpen] = createSignal(false);
  return (
    <DialogRoot open={open()} onOpenChange={setOpen}>
      <DialogTrigger class="Button">Delete project</DialogTrigger>
      <DialogPopup class="Dialog">
        <DialogTitle>Delete this project?</DialogTitle>
        <DialogClose class="Button">Cancel</DialogClose>
      </DialogPopup>
    </DialogRoot>
  );
}
```

## Reading an `.rx` example as SolidJS

| `.rx`                                          | SolidJS                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `source open := false`, `open := true`         | `const [open, setOpen] = createSignal(false)`, `setOpen(true)`             |
| `total = price * count`                        | `const total = createMemo(() => price() * count())`                        |
| `open={open}`                                  | `open={open()}`                                                            |
| `table = createTable({ rows: rows, … })`       | `const table = createTable(() => ({ rows: rows(), … }))`                   |
| `{...dialogTrigger(c)}`                        | `const trigger = dialogTrigger(c)`, then `{...trigger()}`                  |
| `c = use dialog`                               | `const c = useContext(dialog)`, read as `c().open`                         |
| `action save() { … }`                          | `const save = action(function* () { … })`                                  |
| `rows key id = rowsOf(answer)`                 | `const rows = createProjection(() => rowsOf(answer()), [], { key: "id" })` |
| `{if x { … }}`, `{for x in xs key x.id { … }}` | `<Show>`, `<For>`                                                          |

A function takes a function for each argument that may change, and gives one back: its types say which. Don't call it with a
value that was read already, or it won't follow the changes.

## Going to ReactiveScript later

Change the import paths by the first table and turn the app's own `.tsx` into `.rx`. The parts, their props and their CSS
stay as they are.
