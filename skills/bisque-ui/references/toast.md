# Toast

Short messages that appear without taking focus and go away by themselves.

Source after `bisque copy`: `<copy>/toast/toast.rx`. Parts, contexts, functions and props types are its named exports, other types those of `<copy>/types.rx`.

## Anatomy

```rx
import { ToastProvider, ToastViewport, ToastRoot, ToastContent, ToastTitle, ToastDescription, ToastAction, ToastClose, toast } from "./bisque/toast/toast.rx"

component Toasts() {
  c = use toast
  for t in c.toasts {
    <ToastRoot toast={t}>
      <ToastContent>
        <ToastTitle />
        <ToastDescription />
        <ToastAction />
        <ToastClose />
      </ToastContent>
    </ToastRoot>
  }
}

<ToastProvider>
  <ToastViewport>
    <Toasts />
  </ToastViewport>
</ToastProvider>
```

## ToastProvider

Renders no element of its own. Holds the list of toasts and their timers. Inside it, `(use toast).toasts` is the list to render (newest first) and `(use toast).manager` adds, updates and closes toasts. What the manager is told lands in a change of its own, a microtask after the call, so a toast added from inside an action (`await manager.promise(save())`) shows at once rather than when the action ends. A toast's `onClose` and `onRemove` are called the same way.

Props type: `ToastProviderProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `timeout` | `number` | `5000` | How long a toast stays before it closes by itself, in ms, unless it was added with its own `timeout`. `0` keeps toasts until they are closed. |
| `limit` | `number` | `3` | How many toasts show at once. Older ones stay in the list, inert and with `data-limited`, until the ones in front close. |
| `toastManager` | `ToastManager` | `one of the provider's own` | A manager made with `createToastManager()`, for adding toasts from outside the provider. Read once. Without it the provider makes its own. |

## ToastViewport

Renders `<div>`. The element the toasts are rendered in: a `popover="manual"` shown while it is mounted, so it is in the top layer, and a polite live region labelled "Notifications". It comes with the browser's popover styles: give it a position. Hovering it or moving keyboard focus into it expands the stack and pauses the timers; F6 moves focus to it while there are toasts.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-expanded` | Present while the pointer is over the viewport or keyboard focus is in it. |

| CSS variable | Meaning |
| --- | --- |
| `--toast-frontmost-height` | The height of the newest toast that isn't closing, in px. Set once it has been measured. |

## ToastRoot

Renders `<div>`. One toast, for one entry of `(use toast).toasts`. It closes after its timeout, on Escape while focus is in it, and when swiped past the threshold. A toast added with `priority: "high"` gets the `alertdialog` role.

Props type: `ToastRootProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `toast` (required) | `ToastObject` |  | The toast to render: an entry of `(use toast).toasts`. |
| `swipeDirection` | `SwipeDirection \| SwipeDirection[]` | `["down", "right"]` | The directions a swipe closes it in, one or several. Movement the other way is damped. `[]` turns swiping off. |
| `swipeThreshold` | `number` | `40` | How far a swipe must travel to close the toast, in px. A shorter one snaps back. |

| Data attribute | Meaning |
| --- | --- |
| `data-ending-style` | Present while the toast animates out. It stays in the list until the transitions and animations on it and its descendants finish. |
| `data-expanded` | Present while the stack is expanded: the pointer is over the viewport or keyboard focus is in it. |
| `data-limited` | Present on toasts beyond the provider's `limit`. They are inert; hide them. |
| `data-swipe-direction` | The direction the toast is being swiped in, and after a swipe that closed it, the one it left in. Absent otherwise. |
| `data-swiping` | Present while the toast is being dragged. |
| `data-type` | The `type` the toast was added with, such as `success` or `loading`. |

| CSS variable | Meaning |
| --- | --- |
| `--toast-index` | The toast's position among those that aren't closing, newest first, from 0. A closing toast keeps its place in the whole list. |
| `--toast-offset-y` | The heights of the toasts in front of it added up, in px: where it sits when the stack is spread out. |
| `--toast-height` | The toast's own height, in px, measured as if no `height` were set on it. |
| `--toast-swipe-movement-x` | How far the toast has been dragged sideways, in px. Back to `0px` when a short swipe snaps back. |
| `--toast-swipe-movement-y` | How far the toast has been dragged up or down, in px. |

## ToastContent

Renders `<div>`. Holds a toast's text and buttons, so they can be hidden on the toasts behind the front one while the stack is collapsed.

Props type: `DivProps`

| Data attribute | Meaning |
| --- | --- |
| `data-behind` | Present on every toast but the newest. |
| `data-expanded` | Present while the stack is expanded. |

## ToastTitle

Renders `<h2>`. A heading that names the toast: its children, or else the `title` the toast was added with. Renders nothing when it has neither. The toast's `aria-labelledby` points at it.

Props type: `HeadingProps`

| Data attribute | Meaning |
| --- | --- |
| `data-type` | The `type` the toast was added with. |

## ToastDescription

Renders `<p>`. A paragraph that describes the toast: its children, or else the `description` it was added with. Renders nothing when it has neither. The toast's `aria-describedby` points at it.

Props type: `ParagraphProps`

| Data attribute | Meaning |
| --- | --- |
| `data-type` | The `type` the toast was added with. |

## ToastAction

Renders `<button>`. A button for the toast's action. It takes the toast's `actionProps`, with their `children` as its label, and then its own props. Renders nothing without a label.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-type` | The `type` the toast was added with. |

## ToastClose

Renders `<button>`. A button that closes the toast. It is hidden from assistive technology while the stack is collapsed, unless it has focus.

Props type: `ButtonProps`

| Data attribute | Meaning |
| --- | --- |
| `data-type` | The `type` the toast was added with. |

## On an element of your own

Functions that return what a part spreads on its element, and others the family exports: see
[composition](../guides/composition.md). To change a part that has none here, wrap it.

- `ToastContext` is `use toast`.
- `ToastRootContext` is `use toastRoot`.
- `toastViewport(c: ToastContext)`: The live region the toasts are rendered in, spread on the element that holds them. It is a `popover="manual"` shown while mounted: the top layer, with no portal. Being a popover it gets the browser's popover styles (centred, bordered), so give it a position, and `pointer-events: none` where it is empty if it covers the page. Hovering it or moving keyboard focus into it expands the stack and stops the timers. F6 moves focus to it while there are toasts; F6 again goes back. `--toast-frontmost-height` is the newest toast's height.
- `toastClose(r: ToastRootContext)`

## Functions

From `<copy>/functions.js`:

```ts
// For `<ToastProvider toastManager={manager}>`, so that code outside of the components can show a toast.
createToastManager(): ToastManager

/**
 * Adds, updates and closes toasts from anywhere: an event handler, a fetch wrapper, a plain `.ts` module. It
 * holds no toasts itself; every `ToastProvider` it is given to applies what it is told.
 */
type ToastManager = {
  /** Returns the toast's id: the one given, or a new one. */
  add: (options: ToastOptions) => string;
  update: (id: string, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate)) => void;
  /** Without an id, closes every toast. */
  close: (id?: string) => void;
  /**
   * Shows a `"loading"` toast until `promise` settles, then turns it into a `"success"` or `"error"` one. Returns
   * the promise, still rejecting if it rejects. Each call follows its own promise, so answers that arrive out of
   * order each end their own toast. Safe to await inside an action: the loading toast shows at once.
   */
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>;
  subscribe: (listener: ToastListener) => () => void;
};

/** What an app passes to `add` (and, without `id`, to `update`). */
type ToastOptions = {
  /** Adding a toast with the id of one that is showing updates it in place and restarts its timer. */
  id?: string;
  title?: string;
  description?: string;
  /** Free-form: `"success"`, `"error"`, ... Shown as `data-type`. `"loading"` never auto-dismisses. */
  type?: string;
  /** Milliseconds before it closes by itself; `0` never. Default: the provider's `timeout`. */
  timeout?: number;
  /** `"high"` is announced at once (`role="alert"`); `"low"` politely. Default: `"low"`. */
  priority?: "low" | "high";
  /** Called when the toast starts closing. */
  onClose?: () => void;
  /** Called when it has finished animating out and left the list. */
  onRemove?: () => void;
  /** Spread on `ToastAction`; `children` is its label. */
  actionProps?: Record<string, any>;
  /** Anything the app wants to read back when it renders the toast. */
  data?: any;
};

type ToastUpdate = Omit<ToastOptions, "id">;

/** A toast as the provider keeps it. */
type ToastRecord = Omit<ToastOptions, "id"> & {
  id: string;
  /** True from `close` until it has animated out. */
  closing: boolean;
  /** Its measured height in px (0 while closing). */
  height: number;
  /** Changes whenever its auto-dismiss timer must start again from the full timeout. */
  timerKey: number;
};

type ToastPromiseOptions<Value> = {
  /**
   * With an `id`, the loading toast is that toast: one still showing turns back to loading in place, so a retry
   * started from a failed toast's action button is followed by the same toast.
   */
  loading: string | ToastOptions;
  success: string | ToastUpdate | ((value: Value) => string | ToastUpdate);
  error: string | ToastUpdate | ((error: any) => string | ToastUpdate);
};

type ToastListener = {
  add: (options: ToastOptions) => void;
  update: (id: string, updates: ToastUpdate | ((previous: ToastRecord) => ToastUpdate)) => void;
  close: (id: string | undefined) => void;
};
```
