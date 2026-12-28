// Generated from src/sortable/sortable.rx: change that.

// Sortable: reordering the items of a list by drag and drop, and moving items between lists that share a group.
//
// Base UI has no such component. The behaviour follows React Aria's drag and drop model for its reorderable
// ListBox and GridList (Space or Enter on a handle picks an item up, the arrow keys move it, Space or Enter drops
// it, Escape cancels and puts it back, and each step is announced through a live region) and the WAI-ARIA
// Authoring Practices' advice on rearrangeable lists: a keyboard path for every pointer action, and no
// `aria-grabbed`/`aria-dropeffect` (deprecated). dnd-kit's sortable preset is the model for leaving the
// animation to CSS: nothing is cloned, and the items are moved with transforms the consumer writes.
//
// Out of scope: dragging arbitrary things onto arbitrary drop targets, and data in or out of the page (files, text,
// another window). That is the HTML Drag and Drop API (`draggable`, `DataTransfer`, `dragover`/`drop`), which the
// browser already provides; use it directly.
//
// What the platform does, measured in Chromium, Firefox and WebKit (`sortable.platform.browser.test.ts`):
// - Native drag and drop runs from a mouse in all three, but once `dragstart` fires the page gets no more pointer
//   events (Chromium and Firefox send `pointercancel`, WebKit stops sending them), so code can't follow the pointer,
//   only react to `dragover` where it is. It has no keyboard path, and its drag image is the browser's, not the
//   element. The pointer path is therefore pointer events with pointer capture, as Slider's is.
// - Moving the focused row in the DOM (what a keyed list does when the order changes) blurs it in all three. So
//   the DOM doesn't move during a drag: the dragged item and the items it passes are offset through CSS variables,
//   and the order changes once, on drop, after which the handle is focused again by its item's id.
// - Same-document View Transitions run in all three; they aren't used. The offsets are CSS variables, so the
//   consumer's CSS animates the drag (`translate: var(--sortable-x) var(--sortable-y)`, with a `transition` on the
//   items that make way), and nothing has to follow the pointer but the item itself. How a view transition behaves
//   under a moving pointer was not measured.
// - Without a guard, a mouse drag selects the text it passes over in all three: a press that may become a drag stops
//   `selectstart` (and `dragstart`, for an image or link inside an item) until its release.
// Not measured: real touch input (the long press is tested with dispatched events). A Handle has
// `touch-action: none`; an item that is its own handle starts a touch drag after a long press and keeps the page
// from scrolling from then on, so a swipe over the list still scrolls it.
//
// Not done: a wrapping grid (items are measured along one axis per list).
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import {
  createSortable,
  createOrderCache,
  cachedOrder,
  sortableMessages,
  moveInOrder,
  moveInLists,
  sameOrder,
  sameLists,
  copyLists,
} from "../../src/internal/impl/sortable.ts";
import {
  type DivProps,
  type ListProps,
  type ListItemProps,
  type ButtonProps,
  type PartProps,
} from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type SortableOrientation = "vertical" | "horizontal";

// Where an item was and where it is going: `list` is the list's `listId` (`""` for a list in no group) and `index`
// its place in that list's order. `reason` says whether a pointer or the keyboard moved it.
export type SortableDragDetails = import("../../src/internal/impl/sortable.ts").SortableDragDetails;

// The texts announced while an item is moved, and the handle's instructions and role description.
export type SortableMessages = import("../../src/internal/impl/sortable.ts").SortableMessages;

export type SortableMessageDetails = import("../../src/internal/impl/sortable.ts").SortableMessageDetails;

export type SortableDragState = import("../../src/internal/impl/sortable.ts").SortableDragState;

// A group's value: each list's order, by `listId`.
export type SortableLists = Record<string, string[]>;

function ignoreElement(element: HTMLElement): void {
  return undefined;
}

function ignore(): void {
  return undefined;
}

// What a list reads from the group around it. `present` is false outside a group.
export type SortableGroupContext = {
  present: boolean;
  lists: SortableLists;
  disabled: boolean;
  drag: SortableDragState;
  messages: SortableMessages;
  instructionsId: string;
  setElement: (element: HTMLElement) => void;
};

export const sortableGroupScope = createContext<Accessor<SortableGroupContext>>(() => ({
  present: false,
  lists: {},
  disabled: false,
  drag: {
    active: undefined,
    reason: undefined,
    source: undefined,
    over: undefined,
    index: -1,
    x: 0,
    y: 0,
    offsets: {},
    target: undefined,
    side: undefined,
  },
  messages: sortableMessages(undefined),
  instructionsId: "",
  setElement: ignoreElement,
}));

export type SortableContext = {
  // The list's order as shown: the ids of its items. Render the items from it when the order isn't controlled.
  value: string[];
  listId: string;
  orientation: SortableOrientation;
  disabled: boolean;
  // The drag in progress, in this list or another of its group.
  drag: SortableDragState;
  messages: SortableMessages;
  // The id of the hidden element with the keyboard instructions, for a handle's `aria-describedby`.
  instructionsId: string;
  setElement: (element: HTMLElement) => void;
};

export const sortable = createContext<Accessor<SortableContext>>();

export type SortableItemContext = {
  id: string;
  disabled: boolean;
  dragging: boolean;
  setHandle: (element: HTMLElement) => void;
};

export const sortableItemScope = createContext<Accessor<SortableItemContext>>(() => ({
  id: "",
  disabled: false,
  dragging: false,
  setHandle: ignoreElement,
}));

// The hidden elements a list (or a group) needs beside it: the keyboard instructions its handles are described by,
// and the live region its moves are announced in. Beside the list, not in it (a `<ul>` holds only items), and not
// at the end of the body, where a modal dialog around the list would make it inert.
function SortableAnnouncer(props: { instructionsId: string; instructions: string; message: string }) {
  return (
    <div
      style={{
        position: "absolute",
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
      <div id={props.instructionsId} hidden>
        {props.instructions}
      </div>
      <div aria-live="assertive" aria-atomic="true" data-bisque-sortable-announcer="">
        {props.message}
      </div>
    </div>
  );
}

export type SortableGroupProps = {
  // Each list's order, by the lists' `listId`.
  value?: SortableLists;
  defaultValue?: SortableLists;
  // Called when a drop changes an order, with every list's new order and where the item went.
  onValueChange?: (value: SortableLists, details: SortableDragDetails) => void;
  // Nothing in the group can be dragged. Default: false.
  disabled?: boolean;
  // The announced texts, over the English defaults. In a group, the group's are used, not the lists'.
  messages?: Partial<SortableMessages>;
  onSortStart?: (details: SortableDragDetails) => void;
  // The place the dragged item would land changed.
  onSortMove?: (details: SortableDragDetails) => void;
  // The item was dropped, whether or not the order changed.
  onSortEnd?: (details: SortableDragDetails) => void;
  // The drag was called off (Escape, or focus left the handle) and nothing moved.
  onSortCancel?: (details: SortableDragDetails) => void;
  children?: JSX.Element;
} & Omit<DivProps, "children" | "defaultValue">;

// The element that holds a group's lists: the area a drag between them happens in.
export function sortableGroup(g: Accessor<SortableGroupContext>): Accessor<PartProps> {
  // Each value read from the context first, so the object is rebuilt only when one of them changes, not whenever
  // the context does (a drop changes it more than once with the same content).
  const dragging = createMemo(() => g().drag.active !== undefined);
  const isDisabled = createMemo(() => g().disabled);
  const setElement = createMemo(() => g().setElement);
  return createMemo<PartProps>(() => ({
    "data-bisque-sortable-group": "",
    "data-dragging": dragging() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    ref: setElement(),
  }));
}

// Lists that share a group: an item can be dragged from one into another. The group owns every list's order;
// give each SortableRoot inside it a `listId`.
export function SortableGroup(props: SortableGroupProps) {
  const writeElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(el);
  });
  const announce = action(function* (text: string): Generator<unknown, void, any> {
    setMessage(text);
  });
  const endDraft = action(function* (next: SortableLists): Generator<unknown, void, any> {
    const shown = draft();
    if (shown !== undefined && sameLists(shown, next)) {
      setDraft(undefined);
    }
  });
  // The owner's handlers are called in a change of their own (`onFlush`): one that saves must not hold the group.
  const dropped = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    const next = moveInLists(lists(), details.id, details.to.list, details.to.index);
    const change = props.onValueChange;
    const report = props.onSortEnd;
    if (sameLists(next, lists())) {
      if (report) {
        onFlush(() => {
          report(details);
        });
      }
      return;
    }
    setDraft(copyLists(next));
    setUncontrolled(copyLists(next));
    onFlush(() => {
      if (change) {
        change(next, details);
      }
      if (report) {
        report(details);
      }
      onFlush(() => {
        endDraft(next);
      });
    });
  });
  const started = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortStart) {
      const report = props.onSortStart;
      onFlush(() => {
        report(details);
      });
    }
  });
  const overed = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortMove) {
      const report = props.onSortMove;
      onFlush(() => {
        report(details);
      });
    }
  });
  const cancelled = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortCancel) {
      const report = props.onSortCancel;
      onFlush(() => {
        report(details);
      });
    }
  });
  const [uncontrolled, setUncontrolled] = createSignal<SortableLists>(
    untrack(() => copyLists(props.defaultValue)),
  );
  // The order this group moved to on a drop and shows until its owner's `onValueChange` has run (see Slider).
  const [draft, setDraft] = createSignal<SortableLists | undefined>(undefined);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [message, setMessage] = createSignal("");
  const safe: SortableGroupProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => safe.disabled ?? false);
  const lists = createMemo(() => draft() ?? givenValue() ?? uncontrolled());
  const texts = createMemo(() => sortableMessages(latest(() => props.messages)));
  const instructionsId = createId("sortable-instructions");
  const setElement = createRef(writeElement);
  const drag = createSortable(
    element,
    createMemo(() => ({ disabled: givenDisabled(), messages: texts() })),
    started,
    overed,
    dropped,
    cancelled,
    announce,
  );
  const self = createMemo(() => ({
    present: true,
    lists: lists(),
    disabled: givenDisabled(),
    drag: drag,
    messages: texts(),
    instructionsId: instructionsId,
    setElement: setElement,
  }));
  const own = sortableGroup(self);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "disabled",
        "messages",
        "onSortStart",
        "onSortMove",
        "onSortEnd",
        "onSortCancel",
      ]),
    ),
  );
  return (
    <SortableGroupScopeProvider value={self}>
      <div {...merged()}>
        {safe.children}
        <SortableAnnouncer
          instructionsId={instructionsId}
          instructions={texts().instructions}
          message={message()}
        />
      </div>
    </SortableGroupScopeProvider>
  );
}

export type SortableRootProps = {
  // The order: the ids of the items. Render the items from it, in this order.
  value?: string[];
  defaultValue?: string[];
  // Called when a drop changes the order, with the new order and where the item went.
  onValueChange?: (value: string[], details: SortableDragDetails) => void;
  // In a SortableGroup: which of the group's lists this is. Default: "".
  listId?: string;
  // Default: "vertical".
  orientation?: SortableOrientation;
  // Nothing in the list can be dragged, and nothing can be dropped into it. Default: false.
  disabled?: boolean;
  // The announced texts, over the English defaults.
  messages?: Partial<SortableMessages>;
  onSortStart?: (details: SortableDragDetails) => void;
  onSortMove?: (details: SortableDragDetails) => void;
  onSortEnd?: (details: SortableDragDetails) => void;
  onSortCancel?: (details: SortableDragDetails) => void;
  children?: JSX.Element;
} & Omit<ListProps, "children" | "defaultValue">;

// The list's element. `data-dragging` (`pointer` or `keyboard`) while one of its items is dragged,
// `data-drop-target` while a dragged item would land in it.
export function sortableRoot(c: Accessor<SortableContext>): Accessor<PartProps> {
  const listId = createMemo(() => c().listId);
  const orientation = createMemo(() => c().orientation);
  const isDisabled = createMemo(() => c().disabled);
  const setElement = createMemo(() => c().setElement);
  const dragging = createMemo(() => c().drag.active !== undefined && c().drag.source === listId());
  const target = createMemo(() => c().drag.active !== undefined && c().drag.over === listId());
  const reason = createMemo(() => c().drag.reason);
  return createMemo<PartProps>(() => ({
    "data-bisque-sortable-list": listId(),
    "data-orientation": orientation(),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-dragging": dragging() ? reason() : undefined,
    "data-drop-target": target() ? "" : undefined,
    ref: setElement(),
  }));
}

// One list. It owns its order, or, in a SortableGroup, shows the group's order for its `listId`.
export function SortableRoot(props: SortableRootProps) {
  const writeElement = action(function* (el: HTMLElement): Generator<unknown, void, any> {
    setElementSignal(el);
  });
  const announce = action(function* (text: string): Generator<unknown, void, any> {
    setMessage(text);
  });
  const endDraft = action(function* (next: string[]): Generator<unknown, void, any> {
    const shown = draft();
    if (shown !== undefined && sameOrder(shown, next)) {
      setDraft(undefined);
    }
  });
  const dropped = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    const next = moveInOrder(ownOrder(), details.id, details.to.index);
    const change = props.onValueChange;
    const report = props.onSortEnd;
    if (sameOrder(next, ownOrder())) {
      if (report) {
        onFlush(() => {
          report(details);
        });
      }
      return;
    }
    setDraft([...next]);
    setUncontrolled([...next]);
    onFlush(() => {
      if (change) {
        change(next, details);
      }
      if (report) {
        report(details);
      }
      onFlush(() => {
        endDraft(next);
      });
    });
  });
  const started = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortStart) {
      const report = props.onSortStart;
      onFlush(() => {
        report(details);
      });
    }
  });
  const overed = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortMove) {
      const report = props.onSortMove;
      onFlush(() => {
        report(details);
      });
    }
  });
  const cancelled = action(function* (details: SortableDragDetails): Generator<unknown, void, any> {
    if (props.onSortCancel) {
      const report = props.onSortCancel;
      onFlush(() => {
        report(details);
      });
    }
  });
  const g = useContext(sortableGroupScope);
  const [uncontrolled, setUncontrolled] = createSignal<string[]>(
    untrack(() => [...(props.defaultValue ?? [])]),
  );
  // The order this list moved to on a drop and shows until its owner's `onValueChange` has run: an owner that
  // saves before writing `value` shows the old order meanwhile, an optimistic one its guess (see Slider's draft).
  const [draft, setDraft] = createSignal<string[] | undefined>(undefined);
  const [element, setElementSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [message, setMessage] = createSignal("");
  const listId = createMemo(() => props.listId ?? "");
  const safe: SortableRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["value", "disabled"],
    [],
  );
  const givenValue = createMemo(() => safe.value);
  const givenDisabled = createMemo(() => safe.disabled ?? false);
  const ownOrder = createMemo(() => draft() ?? givenValue() ?? uncontrolled());
  // The same array while the order's content is the same (a drop changes it several times with equal content).
  const orderCache = createOrderCache();
  const order = createMemo(() =>
    cachedOrder(orderCache, g().present ? (g().lists[listId()] ?? []) : ownOrder()),
  );
  const isDisabled = createMemo(() => g().disabled || givenDisabled());
  const axis = createMemo(() => props.orientation ?? "vertical");
  const ownTexts = createMemo(() => sortableMessages(latest(() => props.messages)));
  const texts = createMemo(() => (g().present ? g().messages : ownTexts()));
  const ownInstructions = createId("sortable-instructions");
  const instructionsId = createMemo(() => (g().present ? g().instructionsId : ownInstructions));
  const setElement = createRef(writeElement);
  // In a group the group's element runs the drag, across all its lists.
  const ownDrag = createSortable(
    createMemo(() => (g().present ? undefined : element())),
    createMemo(() => ({ disabled: isDisabled(), messages: ownTexts() })),
    started,
    overed,
    dropped,
    cancelled,
    announce,
  );
  const drag = createMemo(() => (g().present ? g().drag : ownDrag));
  const self = createMemo(() => ({
    value: order(),
    listId: listId(),
    orientation: axis(),
    disabled: isDisabled(),
    drag: drag(),
    messages: texts(),
    instructionsId: instructionsId(),
    setElement: setElement,
  }));
  const own = sortableRoot(self);
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(own(), safe, [
        "value",
        "defaultValue",
        "onValueChange",
        "listId",
        "orientation",
        "disabled",
        "messages",
        "onSortStart",
        "onSortMove",
        "onSortEnd",
        "onSortCancel",
      ]),
    ),
  );
  return (
    <SortableProvider value={self}>
      <>
        <ul {...merged()}>{safe.children}</ul>
        <Show when={!g().present}>
          <SortableAnnouncer
            instructionsId={instructionsId()}
            instructions={ownTexts().instructions}
            message={message()}
          />
        </Show>
      </>
    </SortableProvider>
  );
}

export type SortableItemProps = {
  // The item's id in the list's order. Unique across a group.
  id: string;
  // This item can't be dragged (it still makes way for others). Default: false.
  disabled?: boolean;
  children?: JSX.Element;
} & Omit<ListItemProps, "children" | "id">;

// An item. It follows the pointer while dragged and makes way for the dragged item: its offset is in
// `--sortable-x` and `--sortable-y` (`0px` at rest), for the consumer's `translate`. Without a SortableHandle inside
// it, the item is its own handle: it takes focus and the presses and keys that drag it.
export function sortableItem(
  c: Accessor<SortableContext>,
  id: Accessor<string>,
  disabled: Accessor<boolean>,
  handled: Accessor<boolean>,
): Accessor<PartProps> {
  const isActive = createMemo(() => c().drag.active === id());
  const reason = createMemo(() => (isActive() ? c().drag.reason : undefined));
  // Numbers and a flag, not the offset object: a displaced item keeps its offset while the drag goes on elsewhere.
  const shifted = createMemo(() => !isActive() && c().drag.offsets[id()] !== undefined);
  const x = createMemo(() => (isActive() ? c().drag.x : (c().drag.offsets[id()]?.x ?? 0)));
  const y = createMemo(() => (isActive() ? c().drag.y : (c().drag.offsets[id()]?.y ?? 0)));
  const dropSide = createMemo(() => (c().drag.target === id() ? c().drag.side : undefined));
  const ownHandle = createMemo(() => !handled());
  const orientation = createMemo(() => c().orientation);
  const roleDescription = createMemo(() => (ownHandle() ? c().messages.roleDescription : undefined));
  const describedBy = createMemo(() => (ownHandle() ? c().instructionsId : undefined));
  return createMemo<PartProps>(() => ({
    "data-bisque-sortable-item": id(),
    "data-orientation": orientation(),
    "data-dragging": isActive() ? reason() : undefined,
    "data-shifted": shifted() ? "" : undefined,
    "data-drop-target": dropSide(),
    "data-disabled": disabled() ? "" : undefined,
    "data-bisque-sortable-handle": ownHandle() ? "" : undefined,
    tabindex: ownHandle() ? "0" : undefined,
    "aria-roledescription": roleDescription(),
    "aria-describedby": describedBy(),
    "aria-disabled": ownHandle() && disabled() ? "true" : undefined,
    style: { "--sortable-x": `${x()}px`, "--sortable-y": `${y()}px` },
  }));
}

export function SortableItem(props: SortableItemProps) {
  const registerHandle = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setHandled(true);
  });
  const c = useContext(sortable);
  const [handled, setHandled] = createSignal<boolean>(false);
  const givenDisabled = createMemo(() => latest(() => props.disabled) ?? false);
  const isDisabled = createMemo(() => c().disabled || givenDisabled());
  const itemId = createMemo(() => props.id);
  const dragging = createMemo(() => c().drag.active === itemId());
  const own = sortableItem(
    c,
    createMemo(() => props.id),
    isDisabled,
    handled,
  );
  const merged = createMemo(() => latest(() => mergePropsExcept(own(), props, ["id", "disabled"])));
  return (
    <SortableItemScopeProvider
      value={createMemo(() => ({
        id: itemId(),
        disabled: isDisabled(),
        dragging: dragging(),
        setHandle: registerHandle,
      }))}
    >
      <li {...merged()}>{props.children}</li>
    </SortableItemScopeProvider>
  );
}

// What drags its item: a `<button>` with `touch-action: none`, described by the keyboard instructions and
// announced with the messages' `roleDescription`. `aria-pressed` while its item is dragged. Disabled with its
// item or list.
export function sortableHandle(
  c: Accessor<SortableContext>,
  item: Accessor<SortableItemContext>,
  setHandle: Accessor<(element: HTMLElement) => void>,
): Accessor<PartProps> {
  const dragging = createMemo(() => item().dragging);
  const isDisabled = createMemo(() => item().disabled);
  const roleDescription = createMemo(() => c().messages.roleDescription);
  const describedBy = createMemo(() => c().instructionsId);
  return createMemo<PartProps>(() => ({
    type: "button",
    "data-bisque-sortable-handle": "",
    "data-dragging": dragging() ? "" : undefined,
    "data-disabled": isDisabled() ? "" : undefined,
    disabled: isDisabled() ? true : undefined,
    "aria-roledescription": roleDescription(),
    "aria-describedby": describedBy(),
    "aria-pressed": dragging() ? "true" : undefined,
    style: { "touch-action": "none" },
    ref: setHandle(),
  }));
}

export function SortableHandle(props: ButtonProps) {
  const writeHandle = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    item().setHandle(element);
  });
  const c = useContext(sortable);
  const item = useContext(sortableItemScope);
  const setHandle = createRef(writeHandle);
  const own = sortableHandle(c, item, () => setHandle);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const SortableGroupScopeProvider = sortableGroupScope;
const SortableProvider = sortable;
const SortableItemScopeProvider = sortableItemScope;
