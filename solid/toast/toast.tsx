// Generated from src/toast/toast.rx: change that.

// Toasts: short messages that appear without taking focus and go away by themselves.
//
// The viewport is a `popover="manual"` element, open for as long as it is mounted, so the toasts are in the top
// layer without a portal; when a modal <dialog> opens it is raised above it. Everything outside a modal dialog
// is inert, though, in every engine: toasts shown over one can be seen but not reached, and assistive technology
// doesn't get them until it closes. Timers, the queue, swipe and announcements are the library's.
//
// App code adds them through a ToastManager (`createToastManager()` from ../internal/toast.js): pass one to
// ToastProvider as `toastManager` to add toasts from outside the component tree, even from plain `.ts`; inside
// it, `(use toast).manager` is the provider's own. The provider owns the list; the app renders it with
// `for t in (use toast).toasts { <ToastRoot toast={t}> … }`.
import {
  For,
  Show,
  action,
  createContext,
  createMemo,
  createProjection,
  createSignal,
  latest,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import { mergeProps, mergePropsExcept, createId } from "../../src/internal/impl/props.ts";
import { isEmptyView } from "../../src/internal/impl/field.ts";
import {
  createToastManager,
  subscribeToastManager,
  newToastRecord,
  updatedToastRecord,
  placeToasts,
  toastCallbacks,
  callToasts,
  createPausableTimeout,
  createWindowFocus,
  createToastHotkey,
  handOffToastFocus,
  isFocusVisible,
  containsTarget,
  createElementHeight,
  swipeDirections,
  createToastLayer,
  createExitWait,
} from "../../src/internal/impl/toast.ts";
import { createSwipe } from "../../src/internal/impl/swipe.ts";
import {
  type DivProps,
  type ButtonProps,
  type HeadingProps,
  type ParagraphProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type ToastManager = import("../../src/internal/impl/toast.ts").ToastManager;

export type ToastOptions = import("../../src/internal/impl/toast.ts").ToastOptions;

export type ToastRecord = import("../../src/internal/impl/toast.ts").ToastRecord;

// A toast as the list holds it: its options, `closing`, `height`, and where it stands in the stack (`index`,
// `visibleIndex`, `offsetY`, `limited`).
export type ToastObject = import("../../src/internal/impl/toast.ts").PlacedToast;

export type SwipeDirection = "up" | "down" | "left" | "right";

export type ToastContext = {
  // Newest first. Rows keep their identity by id across updates, so a `for` over it keeps each ToastRoot.
  toasts: ToastObject[];
  manager: ToastManager;
  timeout: number;
  // The pointer is over the viewport or keyboard focus is in it: the stack is spread out.
  expanded: boolean;
  focused: boolean;
  // Auto-dismiss timers are stopped: expanded, or the window doesn't have focus.
  paused: boolean;
  viewport: HTMLElement | undefined;
  setViewport: (element: HTMLElement) => void;
  setHovering: (hovering: boolean) => void;
  setFocused: (focused: boolean) => void;
  setHeight: (id: string, height: number) => void;
  close: (id: string | undefined) => void;
  remove: (id: string) => void;
};

export const toast = createContext<Accessor<ToastContext>>();

export type ToastProviderProps = {
  // Default time before a toast closes by itself, in ms; 0 never. Default: 5000.
  timeout?: number;
  // How many toasts show at once. Older ones stay in the list as `limited` (inert, `data-limited`). Default: 3.
  limit?: number;
  // A manager app code can reach from outside the tree. Read once. Default: one of the provider's own.
  toastManager?: ToastManager;
  children?: JSX.Element;
};

export function ToastProvider(props: ToastProviderProps) {
  const add = action(function* (options: ToastOptions): Generator<unknown, void, any> {
    const id = options.id ?? "";
    const existing = records().find((r) => r.id === id);
    if (existing !== undefined && !existing.closing) {
      // The same id again updates the toast in place and gives it its full time again.
      const next = updatedToastRecord(existing, options, true);
      setRecords((rs) => rs.map((r) => (r.id === id ? next : r)));
      return;
    }
    const record = newToastRecord(options);
    setRecords((rs) => [record, ...rs.filter((r) => r.id !== id)]);
  });
  const update = action(function* (id: string, updates: any): Generator<unknown, void, any> {
    const existing = records().find((r) => r.id === id);
    // A closing toast keeps what it had: a late promise result mustn't hold up its exit.
    if (existing === undefined || existing.closing) {
      return;
    }
    const next = updatedToastRecord(existing, updates, existing.type === "loading");
    setRecords((rs) => rs.map((r) => (r.id === id ? next : r)));
  });
  // A toast's `onClose` and `onRemove` are the app's, called in a change of their own: one that is an action
  // awaiting a request (marking a notice read) would otherwise hold the toast's exit until the server answers.
  const close = action(function* (id: string | undefined): Generator<unknown, void, any> {
    const callbacks = toastCallbacks(records(), id, "onClose");
    onFlush(() => {
      callToasts(callbacks);
    });
    const anyLeft = id !== undefined && records().some((r) => !r.closing && r.id !== id);
    setRecords((rs) =>
      rs.map((r) =>
        (id === undefined || r.id === id) && !r.closing ? { ...r, closing: true, height: 0 } : r,
      ),
    );
    if (!anyLeft) {
      writeHovering(false);
      writeFocused(false);
    }
  });
  const remove = action(function* (id: string): Generator<unknown, void, any> {
    const callbacks = toastCallbacks(records(), id, "onRemove");
    onFlush(() => {
      callToasts(callbacks);
    });
    setRecords((rs) => rs.filter((r) => r.id !== id));
  });
  const setHeight = action(function* (id: string, height: number): Generator<unknown, void, any> {
    const i = records().findIndex((r) => r.id === id);
    if (i < 0 || records()[i].closing || records()[i].height === height) {
      return;
    }
    setRecords((rs) => rs.map((r) => (r.id === id ? { ...r, height: height } : r)));
  });
  const setViewport = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    writeViewport(element);
  });
  const setHovering = action(function* (next: boolean): Generator<unknown, void, any> {
    writeHovering(next);
  });
  const setFocused = action(function* (next: boolean): Generator<unknown, void, any> {
    writeFocused(next);
  });
  // The manager is called from app code, often inside the app's own action: `await manager.promise(save())` adds
  // the loading toast in the action's run, and the action holds every write of its run until it ends, so the toast
  // would only appear with the answer. What the manager is told lands in a change of its own (`onFlush`).
  const received = action(function* (options: ToastOptions): Generator<unknown, void, any> {
    onFlush(() => {
      add(options);
    });
  });
  const receivedUpdate = action(function* (id: string, updates: any): Generator<unknown, void, any> {
    onFlush(() => {
      update(id, updates);
    });
  });
  const receivedClose = action(function* (id: string | undefined): Generator<unknown, void, any> {
    onFlush(() => {
      close(id);
    });
  });
  const [records, setRecords] = createSignal<ToastRecord[]>([]);
  const [hovering, writeHovering] = createSignal(false);
  const [focused, writeFocused] = createSignal(false);
  const [viewport, writeViewport] = createSignal<HTMLElement | undefined>(undefined);
  const timeout = createMemo(() => props.timeout ?? 5000);
  const limit = createMemo(() => props.limit ?? 3);
  const manager = createMemo(() => untrack(() => props.toastManager) ?? createToastManager());
  const windowFocused = createWindowFocus();
  const isExpanded = createMemo(() => hovering() || focused());
  const isPaused = createMemo(() => isExpanded() || !windowFocused());
  // A keyed equation, not the source: `source … key id` doesn't keep rows by id in 0.3.1, and every write
  // here replaces a record.
  const toastsNow = createMemo(() => placeToasts(records(), limit()));
  const toasts = createProjection(() => toastsNow(), [], { key: "id" });
  subscribeToastManager(manager, received, receivedUpdate, receivedClose);
  return (
    <ToastContextProvider
      value={createMemo(() => ({
        toasts: toasts,
        manager: manager(),
        timeout: timeout(),
        expanded: isExpanded(),
        focused: focused(),
        paused: isPaused(),
        viewport: viewport(),
        setViewport: setViewport,
        setHovering: setHovering,
        setFocused: setFocused,
        setHeight: setHeight,
        close: close,
        remove: remove,
      }))}
    >
      {<>{props.children}</>}
    </ToastContextProvider>
  );
}

// The live region the toasts are rendered in, spread on the element that holds them. It is a `popover="manual"`
// shown while mounted: the top layer, with no portal. Being a popover it gets the browser's popover styles
// (centred, bordered), so give it a position, and `pointer-events: none` where it is empty if it covers the page.
// Hovering it or moving keyboard focus into it expands the stack and stops the timers. F6 moves focus to it while
// there are toasts; F6 again goes back. `--toast-frontmost-height` is the newest toast's height.
export function toastViewport(c: Accessor<ToastContext>): Accessor<PartProps> {
  const enter = action(function* (): Generator<unknown, void, any> {
    c().setHovering(true);
  });
  const leave = action(function* (): Generator<unknown, void, any> {
    c().setHovering(false);
  });
  const focusIn = action(function* (event: FocusEvent): Generator<unknown, void, any> {
    if (!c().focused && isFocusVisible(event.target)) {
      c().setFocused(true);
    }
  });
  const focusOut = action(function* (event: FocusEvent): Generator<unknown, void, any> {
    if (c().focused && !containsTarget(c().viewport, event.relatedTarget)) {
      c().setFocused(false);
    }
  });
  const front = createMemo(() => c().toasts.find((t) => !t.closing));
  return createMemo<PartProps>(() => ({
    role: "region",
    popover: "manual",
    tabindex: "-1",
    "aria-live": "polite",
    "aria-atomic": "false",
    "aria-relevant": "additions text",
    "aria-label": "Notifications",
    "data-expanded": c().expanded ? "" : undefined,
    "data-bisque-toast-viewport": "",
    style: {
      "--toast-frontmost-height":
        front() !== undefined && front()!.height > 0 ? `${front()!.height}px` : undefined,
    },
    ref: c().setViewport,
    onMouseEnter: enter,
    onMouseMove: enter,
    onMouseLeave: leave,
    onFocusIn: focusIn,
    onFocusOut: focusOut,
  }));
}

export function ToastViewport(props: DivProps) {
  const c = useContext(toast);
  createToastHotkey(
    createMemo(() => c().toasts.length > 0),
    createMemo(() => c().viewport),
  );
  createToastLayer(createMemo(() => c().viewport));
  const own = toastViewport(c);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  // High-priority toasts are announced once, assertively, from here; their roots are hidden from assistive
  // technology until the user moves into the viewport. Inside the viewport, so they share its top layer: outside
  // it they would be under the inert page whenever a modal dialog is open.
  const urgent = createMemo(() => c().toasts.filter((t) => t.priority === "high" && !t.closing));
  return (
    <div {...merged()}>
      {props.children}
      <Show when={!c().focused && urgent().length > 0}>
        <div
          style={{
            position: "fixed",
            width: "1px",
            height: "1px",
            margin: "-1px",
            padding: "0",
            overflow: "hidden",
            clip: "rect(0 0 0 0)",
            "white-space": "nowrap",
            border: "0",
          }}
        >
          <For each={urgent()}>
            {(t) => (
              <div role="alert" aria-atomic="true">
                <div>{t.title}</div>
                <div>{t.description}</div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

export type ToastRootContext = {
  toast: ToastObject;
  expanded: boolean;
  titleId: string | undefined;
  descriptionId: string | undefined;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
  close: () => void;
};

export const toastRoot = createContext<Accessor<ToastRootContext>>();

export type ToastRootProps = {
  toast: ToastObject;
  // Where a swipe dismisses it. `[]` turns swiping off. Default: ["down", "right"].
  swipeDirection?: SwipeDirection | SwipeDirection[];
  // How far a swipe must travel to dismiss, in px. Default: 40.
  swipeThreshold?: number;
  children?: JSX.Element;
} & Omit<DivProps, "children">;

// One toast. It closes after its timeout, on Escape while focus is in it, and when swiped past the threshold.
// While dragged it carries `data-swiping` and `--toast-swipe-movement-x`/`-y`; `--toast-index`,
// `--toast-offset-y` and `--toast-height` place it in the stack. Animate it in with `@starting-style`; while it
// closes it has `data-ending-style`, and it leaves the list when its animations have finished.
export function ToastRoot(props: ToastRootProps) {
  const setElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    writeElement(el);
  });
  const setTitleId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeTitleId(id);
  });
  const setDescriptionId = action(function* (id: string | undefined): Generator<unknown, void, any> {
    writeDescriptionId(id);
  });
  const closeThis = action(function* (): Generator<unknown, void, any> {
    c().close(t().id);
  });
  const swiped = action(function* (direction: SwipeDirection): Generator<unknown, void, any> {
    c().close(t().id);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (event.key === "Escape" && !event.defaultPrevented) {
      c().close(t().id);
    }
  });
  // Gone from the list once it has animated out.
  const removeThis = action(function* (): Generator<unknown, void, any> {
    c().remove(t().id);
  });
  const c = useContext(toast);
  const [element, writeElement] = createSignal<HTMLElement | undefined>(undefined);
  const [titleId, writeTitleId] = createSignal<string | undefined>(undefined);
  const [descriptionId, writeDescriptionId] = createSignal<string | undefined>(undefined);
  const t = createMemo(() => props.toast);
  const closing = createMemo(() => t().closing);
  const directions = createMemo(() =>
    swipeDirections(
      latest(() => props.swipeDirection),
      ["down", "right"],
    ),
  );
  const swipe = createSwipe(
    element,
    createMemo(() => ({
      enabled: !closing() && directions().length > 0,
      directions: directions(),
      threshold: latest(() => props.swipeThreshold) ?? 40,
      velocity: 0,
      textSelector: "",
    })),
    swiped,
  );
  createPausableTimeout(
    createMemo(() => !closing() && t().type !== "loading"),
    createMemo(() => c().paused || swipe.swiping),
    createMemo(() => t().timeout ?? c().timeout),
    createMemo(() => t().timerKey),
    closeThis,
  );
  const height = createElementHeight(element);
  createExitWait(closing, element, removeThis);
  const urgent = createMemo(() => t().priority === "high");
  const own = createMemo(() => ({
    role: urgent() ? "alertdialog" : "dialog",
    tabindex: "0",
    "aria-modal": "false",
    "aria-labelledby": titleId(),
    "aria-describedby": descriptionId(),
    "aria-hidden": urgent() && !c().focused ? "true" : undefined,
    inert: t().limited ? true : undefined,
    "data-bisque-toast": "",
    "data-type": t().type,
    "data-expanded": c().expanded ? "" : undefined,
    "data-limited": t().limited ? "" : undefined,
    "data-swiping": swipe.swiping ? "" : undefined,
    "data-swipe-direction": swipe.direction,
    "data-ending-style": closing() ? "" : undefined,
    style: {
      "--toast-index": `${closing() ? t().index : t().visibleIndex}`,
      "--toast-offset-y": `${t().offsetY}px`,
      "--toast-height": t().height > 0 ? `${t().height}px` : undefined,
      "--toast-swipe-movement-x": `${swipe.x}px`,
      "--toast-swipe-movement-y": `${swipe.y}px`,
    },
    ref: setElement,
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() =>
    latest(() => mergePropsExcept(own(), props, ["toast", "swipeDirection", "swipeThreshold"])),
  );
  watch(
    () => [height()] as const,
    ([$0]) => {
      return c().setHeight(t().id, $0);
    },
  );
  watch(
    () => [closing()] as const,
    ([$0]) => {
      if ($0) {
        handOffToastFocus(element());
      }
    },
  );
  return (
    <ToastRootProvider
      value={createMemo(() => ({
        toast: t(),
        expanded: c().expanded,
        titleId: titleId(),
        descriptionId: descriptionId(),
        setTitleId: setTitleId,
        setDescriptionId: setDescriptionId,
        close: closeThis,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </ToastRootProvider>
  );
}

// Holds a toast's text and buttons. `data-behind` is on every toast but the frontmost.
export function ToastContent(props: DivProps) {
  const r = useContext(toastRoot);
  const own = createMemo(() => ({
    "data-expanded": r().expanded ? "" : undefined,
    "data-behind": r().toast.visibleIndex > 0 ? "" : undefined,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

// The toast's title: its children, or else the `title` it was added with. Renders nothing when it has neither.
export function ToastTitle(props: HeadingProps) {
  const children = createMemo(() => props.children);
  const r = useContext(toastRoot);
  const id = createId("toast-title");
  const ownChildren = createMemo(() => !isEmptyView(children()));
  const text = createMemo(() => r().toast.title);
  const present = createMemo(() => ownChildren() || (text() !== undefined && text() !== ""));
  const merged = createMemo(() => latest(() => mergeProps({ id: id, "data-type": r().toast.type }, props)));
  // No cleanup: an action called while the toast's row is being disposed throws ACTION_CALLED_IN_OWNED_SCOPE.
  watch(
    () => [present()] as const,
    ([$0]) => {
      return r().setTitleId($0 ? id : undefined);
    },
  );
  return (
    <Show when={present()}>
      <h2 {...merged()}>
        <Show when={ownChildren()} fallback={<>{text()}</>}>
          {children()}
        </Show>
      </h2>
    </Show>
  );
}

// The toast's description: its children, or else the `description` it was added with.
export function ToastDescription(props: ParagraphProps) {
  const children = createMemo(() => props.children);
  const r = useContext(toastRoot);
  const id = createId("toast-description");
  const ownChildren = createMemo(() => !isEmptyView(children()));
  const text = createMemo(() => r().toast.description);
  const present = createMemo(() => ownChildren() || (text() !== undefined && text() !== ""));
  const merged = createMemo(() => latest(() => mergeProps({ id: id, "data-type": r().toast.type }, props)));
  // No cleanup: an action called while the toast's row is being disposed throws ACTION_CALLED_IN_OWNED_SCOPE.
  watch(
    () => [present()] as const,
    ([$0]) => {
      return r().setDescriptionId($0 ? id : undefined);
    },
  );
  return (
    <Show when={present()}>
      <p {...merged()}>
        <Show when={ownChildren()} fallback={<>{text()}</>}>
          {children()}
        </Show>
      </p>
    </Show>
  );
}

// A button for the toast's action. Takes the toast's `actionProps` (their `children` as its label) and its own;
// renders nothing without a label.
export function ToastAction(props: ButtonProps) {
  const children = createMemo(() => props.children);
  const r = useContext(toastRoot);
  const given = createMemo(() => r().toast.actionProps);
  const ownChildren = createMemo(() => !isEmptyView(children()));
  const label = createMemo(() => (given() !== undefined ? given()!.children : undefined));
  const result1 = createMemo(() => given() ?? {});
  const actionRest = createMemo(() => omit(result1(), "children"));
  const own = createMemo(() => mergeProps({ type: "button", "data-type": r().toast.type }, actionRest()));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return (
    <Show when={ownChildren() || (label() !== undefined && label() !== "")}>
      <button {...merged()}>
        <Show when={ownChildren()} fallback={<>{label()}</>}>
          {children()}
        </Show>
      </button>
    </Show>
  );
}

export function toastClose(r: Accessor<ToastRootContext>): Accessor<PartProps> {
  const press = action(function* (): Generator<unknown, void, any> {
    r().close();
  });
  const focus = action(function* (): Generator<unknown, void, any> {
    setHasFocus(true);
  });
  const blur = action(function* (): Generator<unknown, void, any> {
    setHasFocus(false);
  });
  const [hasFocus, setHasFocus] = createSignal(false);
  return createMemo<PartProps>(() => ({
    type: "button",
    "aria-hidden": !r().expanded && !hasFocus() ? "true" : "false",
    "data-type": r().toast.type,
    onClick: press,
    onFocus: focus,
    onBlur: blur,
  }));
}

export function ToastClose(props: ButtonProps) {
  const r = useContext(toastRoot);
  const own = toastClose(r);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const ToastContextProvider = toast;
const ToastRootProvider = toastRoot;
