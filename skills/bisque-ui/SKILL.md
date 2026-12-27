---
name: bisque-ui
description: Build UI in a ReactiveScript (.rx) or SolidJS (.tsx) app with bisque-ui, the headless, unstyled, accessible component library (Dialog, Popover, Menu, Select, Combobox, Tabs, Form, Field, Switch, Table, Toast and more). Use when adding, styling, animating, composing or wrapping Bisque parts, building a widget it doesn't have, wiring parts to a server (loading, saving, submitting), or when an app's code imports from a copied `bisque` folder or from `bisque-ui/solid`.
license: MIT
---

# Using Bisque in an app

Each part renders one native element with the right ARIA, keyboard and focus behavior, and no styles. What current
Chrome, Firefox and Safari do natively is left to the browser: a dialog is a `<dialog>`, popups are `popover`
elements placed with CSS anchor positioning, disclosures are `<details>`, checkboxes are checkboxes. So there is no
Portal, Positioner, Backdrop or focus-trap part, and no positioning engine. Don't look for them or add them.

In a SolidJS app (`.tsx`), read [guides/solidjs.md](guides/solidjs.md) first: it has the setup and the imports, in place of
those below, and how to read the `.rx` examples.

ReactiveScript and Bisque are both newer than what you remember. Read, don't guess:

| Before you                                | Read                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| write `.rx`, once                         | `node_modules/@reactivescript/compiler/guide/language.md` (one page), and `async.md` for a server |
| choose a family                           | [references/components.md](references/components.md): every one, in a line                        |
| use a family                              | `references/<family>.md`: anatomy, props, `data-*` attributes, CSS variables, functions           |
| style or animate                          | [guides/styling.md](guides/styling.md)                                                            |
| wrap a part, or change its element        | [guides/composition.md](guides/composition.md)                                                    |
| build a widget that isn't a family        | [guides/custom-widgets.md](guides/custom-widgets.md)                                              |
| build a form, a survey or a quiz          | [guides/forms.md](guides/forms.md)                                                                |
| load, save or search on a server          | [guides/server-data.md](guides/server-data.md)                                                    |
| build a table that sorts or filters       | [guides/table.md](guides/table.md)                                                                |
| build a calendar, or hundreds of anything | [guides/busy-screens.md](guides/busy-screens.md)                                                  |

## Setup

ReactiveScript 0.4 resolves an `.rx` import only by relative path, so the library is copied into the app. Find the copy
by its `.bisque-copy.json`. Without one, install from GitHub; never `pnpm dlx bisque-ui`, which would run whatever the
registry serves under the name.

```bash
pnpm add github:cgaaf/bisque @reactivescript/runtime solid-js@2.0.4 @solidjs/web@2.0.4 @solidjs/signals@2.0.4
pnpm exec bisque copy src/bisque
```

- Keep all three Solid packages at 2.0.4. With 2.0.5 and later, an `effect` over a list or an object stops running, with
  no error. Without `@solidjs/signals`, pnpm picks a newer one.
- The tsconfig that `rx-tsc` reads must exclude the copy's `.d.rx` files: `"exclude": ["**/*.d.rx"]`.
- After updating the package, copy again. Never edit the copy or add files to it: `copy` replaces it.

## Imports

| What                                                 | From, by a path relative to the file |
| ---------------------------------------------------- | ------------------------------------ |
| Parts, and their contexts, functions and props types | `bisque/<family>/<family>.rx`        |
| Functions such as `mergeProps`                       | `bisque/functions.js`                |
| Types such as `ButtonProps`                          | `bisque/types.rx`                    |
| Primitives such as `createListFocus`                 | `bisque/primitives/<file>.rx`        |

Nothing from `bisque/internal/`: it changes without notice.

## Parts

```rx
import { DialogRoot, DialogTrigger, DialogPopup, DialogTitle, DialogDescription, DialogClose } from "./bisque/dialog/dialog.rx"

export component DeleteProject() {
  <DialogRoot>
    <DialogTrigger class="Button">Delete project</DialogTrigger>
    <DialogPopup class="Dialog">
      <DialogTitle>Delete this project?</DialogTitle>
      <DialogDescription>Its files are removed for everyone.</DialogDescription>
      <DialogClose class="Button">Cancel</DialogClose>
    </DialogPopup>
  </DialogRoot>
}
```

- A `…Root` holds the state and the other parts read it from a context, so put your own markup between them freely. A
  part outside its Root fails with a message that names the context.
- Every part passes `class`, `style`, `id`, `data-*`, `aria-*` and handlers on to its element. Classes and styles are
  joined, and your handler runs before the part's.
- The names repeat in every family: `value`, `defaultValue` and `onValueChange`; `open`, `defaultOpen` and `onOpenChange`;
  `checked`; `disabled`; `readOnly`; `orientation`; `loopFocus`; `closeOnClick`; `keepMounted`. `on…Change` is called while
  something changes, `on…Committed` when a drag or an edit ends.
- With only the `default…` the part holds the state. With the value itself your app does: change it in `on…Change`, or
  nothing moves.
- A popup's content is rendered when it first opens, and stays. A field the form needs before that goes outside of it.

## Which way to build it

Take the first that fits. Each step down leaves more of the accessibility to you.

1. A family, styled. Two that are close: Select has a list to pick from, Combobox also a field to search it, Command is a
   menu of actions with a search, Trigger Menu suggests while someone types `@` or `/` in a text. Tags Input is a list
   of values, Token Input a text with tokens in it.
2. A component of your own around a family's parts.
3. A part's behavior on an element of your own, through its function.
4. The primitives, for a widget no family covers.

## `.rx` is not TypeScript with JSX

What goes wrong most, each with the compiler's own code in `guide/diagnostics.md`:

- State is `source x := 0`, written with `:=` in a handler or an action. `x = …` is an equation, and is never written.
- Markup exists only in a component's view: no JSX in a variable, a prop or a callback, and no `render` props.
  Conditions and lists are `{if c { … } else { … }}` and `{for x in xs { … }}`, not `&&` and `.map`.
- An inline arrow's parameter takes no type (`(event) => …`, not `(event: Event) => …`). A named action's does.
- A function that writes is an `action`, also when you pass it to a primitive: `createShortcut("mod+k", openMenu, {})`. Only
  a prop of an element or a part may be an arrow that writes.
- There is no `as`, `!`, `typeof`, `new`, `Math`, `Number`, `JSON`, `window` or `document`. Put such code in a `.js` or `.ts`
  module with a `.d.rx` beside it (`guide/libraries.md`), and import it.
- Import types from an `.rx` file. One from a `.ts` file passes every check and then breaks the build.
- A call that sets something up must be bound to a name, even an unused one: `_keys = createShortcut(…)`.

## Before you call it done

1. `pnpm exec bisque check src/App.rx`: the compiler's errors for a file and all it imports, in well under a second.
2. `pnpm exec rx-tsc --noEmit`: wrong prop names and types.
3. In a browser: reach and use it with the keyboard alone, and check that Escape closes what opened and focus returns.
   Everything that takes input has a name: a label, or `aria-label`.

Current Chrome, Firefox and Safari only, with no fallbacks. Server rendering is untested.
