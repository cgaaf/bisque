// Generated from src/trigger-menu/trigger-menu.rx: change that.

// Suggestions while someone writes: people after `@`, commands after `/`. Focus stays in the text, as in Command, and
// the popup is placed at the trigger. The text is a Textarea, an Input or a TokenInput inside the root.
//
// What is typed is read from the field itself, so the field keeps its own value, and undo takes back a choice.
import {
  Loading,
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  latest,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { watch } from "../watch.ts";
import {
  mergeProps,
  mergePropsExcept,
  withoutHandlers,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createOptionList } from "../../src/internal/impl/option-list.ts";
import { createTriggerMatch } from "../../src/internal/impl/trigger-menu.ts";
import { createPopoverState, popoverPopupProps, type PopoverState } from "../internal/popover.tsx";
import { createOnce } from "../../src/internal/impl/native.ts";
import { elementText } from "../../src/internal/impl/listbox.ts";
import { Textarea, type TextareaComponentProps } from "../textarea/textarea.tsx";
import { Input, type InputComponentProps } from "../input/input.tsx";
import { TokenInput, type TokenInputProps } from "../token-input/token-input.tsx";
import { type ButtonProps, type DivProps, type PartProps, type PlacementProps } from "../types.tsx";
import type { JSX } from "@solidjs/web";

export type TriggerMenuTrigger = {
  // What opens the menu: "@", "/", "#", or a few characters.
  char: string;
  // Where it may be: "word" is at the start of a word, "start" only at the start of the text. Default: "word".
  boundary?: "word" | "start" | "any";
  // Whether what is typed after it may have spaces, for full names. Default: false.
  spaces?: boolean;
  // The most characters typed after it, until it is text again. Default: 50.
  maxLength?: number;
  // The type of the token that an item inserts in a TokenInput. Default: "mention".
  type?: string;
  // How typing narrows the items, as Command's `filter`. `false` for results a server has filtered. Default: "fuzzy".
  filter?: "fuzzy" | "contains" | "startsWith" | false | ((label: string, query: string) => boolean | number);
};

export type TriggerMenuMatch = { char: string; query: string };

export type TriggerMenuContext = {
  popover: PopoverState;
  // Whether a trigger is being typed. The popup shows then, if it has something to show.
  open: boolean;
  // Whether the popup shows.
  shown: boolean;
  // The trigger, and what is typed after it.
  char: string;
  query: string;
  // How many items match.
  count: number;
  loading: boolean;
  // Whether the popup's content has been needed yet.
  mounted: boolean;
  listId: string;
  anchorName: string;
  // Where the trigger is in the field: the popup's anchor.
  x: number;
  y: number;
  height: number;
  setField: (element: HTMLElement) => void;
  setPopup: (element: HTMLElement) => void;
  setHasEmpty: (present: boolean) => void;
  keyDown: (event: KeyboardEvent) => void;
  // Puts an item in the text: `insert`, else the trigger, the label and a space.
  choose: (value: string, label: string, insert: string | undefined) => void;
  // Types a trigger at the caret, which opens its menu.
  start: (char: string) => void;
};

export const triggerMenu = createContext<Accessor<TriggerMenuContext>>();

export type TriggerMenuRootProps = {
  // The triggers. Each has a TriggerMenuList.
  triggers: TriggerMenuTrigger[];
  // Called with an item's value once it is in the text, and with the trigger.
  onInsert?: (value: string, char: string) => void;
  // Called with the trigger and what is typed after it as they change, and with undefined when the menu closes.
  onMatchChange?: (match: TriggerMenuMatch | undefined) => void;
  // Highlight the best match, so that Enter inserts it. Default: true.
  autoHighlight?: boolean;
  // Whether the arrow keys go from the last item to the first. Default: true.
  loopFocus?: boolean;
  // Items are on their way: TriggerMenuEmpty stays empty and the list is `aria-busy`.
  loading?: boolean;
  children?: JSX.Element;
};

export function TriggerMenuRoot(props: TriggerMenuRootProps) {
  // The app's handlers run in a change of their own, as in Combobox.
  const changed = action(function* (match: TriggerMenuMatch | undefined): Generator<unknown, void, any> {
    if (props.onMatchChange) {
      const report = props.onMatchChange;
      onFlush(() => {
        report(match);
      });
    }
  });
  const highlighted = action(function* (value: string | undefined): Generator<unknown, void, any> {});
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (!shown() || event.defaultPrevented) {
      return;
    }
    if (count() > 0 && keys.press(event)) {
      return;
    }
    if (event.key === "Escape" || (event.key === "Tab" && !event.shiftKey && keys.choose())) {
      event.preventDefault();
      if (event.key === "Escape") {
        actions.dismiss();
      }
    }
  });
  const choose = action(function* (
    value: string,
    label: string,
    insert: string | undefined,
  ): Generator<unknown, void, any> {
    const used = char();
    const report = props.onInsert;
    const inserted = () => {
      if (report) {
        report(value, used);
      }
    };
    if (insert === undefined) {
      actions.insertItem({ type: current()?.type ?? "mention", value: value, label: label }, inserted);
    } else {
      actions.insert(insert, inserted);
    }
  });
  const start = action(function* (next: string): Generator<unknown, void, any> {
    actions.start(next);
  });
  const writeField = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setFieldSignal(element);
  });
  const setHasEmpty = action(function* (present: boolean): Generator<unknown, void, any> {
    writeHasEmpty(present);
  });
  const writePopup = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setPopupSignal(element);
  });
  const [field, setFieldSignal] = createSignal<HTMLElement | undefined>(undefined);
  // The popup again, apart from the popover's state: whether that opens depends on what is counted in this element.
  const [popup, setPopupSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [hasEmpty, writeHasEmpty] = createSignal<boolean>(false);
  const id = createId("trigger-menu");
  const triggers = createMemo(() => latest(() => props.triggers));
  // `loading` is often read from an answer that can fail, which is the app's to show, as in Combobox.
  const safe = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["loading"],
    [],
  );
  const isLoading = createMemo(() => safe.loading ?? false);
  const [match, actions] = createTriggerMatch(field, triggers, changed);
  const isOpen = createMemo(() => match().open);
  const char = createMemo(() => match().char);
  const query = createMemo(() => match().query);
  const x = createMemo(() => match().x);
  const y = createMemo(() => match().y);
  const height = createMemo(() => match().height);
  const current = createMemo(() => triggers().find((trigger) => trigger.char === char()));
  const filter = createMemo(() => current()?.filter ?? "fuzzy");
  const autoHighlight = createMemo(() => latest(() => props.autoHighlight) ?? true);
  const loop = createMemo(() => latest(() => props.loopFocus) ?? true);
  const options = createMemo(() => ({
    filter: filter(),
    autoHighlight: autoHighlight(),
    loop: loop(),
    quiet: true,
  }));
  const [count, keys] = createOptionList(
    field,
    createMemo(() => (isOpen() ? popup() : undefined)),
    query,
    options,
    highlighted,
  );
  const shown = createMemo(() => isOpen() && (count() > 0 || hasEmpty() || isLoading()));
  const popover = createPopoverState(shown, false, () => undefined);
  const mounted = createOnce(isOpen);
  const setField = createRef(writeField);
  const setPopup = createRef(writePopup);
  return (
    <TriggerMenuProvider
      value={createMemo(() => ({
        popover: popover(),
        open: isOpen(),
        shown: shown(),
        char: char(),
        query: query(),
        count: count(),
        loading: isLoading(),
        mounted: mounted(),
        listId: `${id}-list`,
        anchorName: `--${id}`,
        x: x(),
        y: y(),
        height: height(),
        setField: setField,
        setPopup: setPopup,
        setHasEmpty: setHasEmpty,
        keyDown: keyDown,
        choose: choose,
        start: start,
      }))}
    >
      {<>{props.children}</>}
    </TriggerMenuProvider>
  );
}

// For the field that is written in. A text keeps its `textbox` role: only in a single line is it a combobox.
export function triggerMenuField(c: Accessor<TriggerMenuContext>, combobox: boolean): Accessor<PartProps> {
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    c().keyDown(event);
  });
  const setField = createMemo(() => c().setField);
  const listId = createMemo(() => c().listId);
  const anchorName = createMemo(() => c().anchorName);
  const shown = createMemo(() => c().shown);
  return createMemo<PartProps>(() => ({
    role: combobox ? "combobox" : undefined,
    "aria-haspopup": "listbox",
    "aria-autocomplete": "list",
    "aria-expanded": combobox ? (shown() ? "true" : "false") : undefined,
    "aria-controls": shown() ? listId() : undefined,
    "data-popup-open": shown() ? "" : undefined,
    style: { "anchor-name": anchorName() },
    ref: setField(),
    onKeyDown: keyDown,
  }));
}

// A Textarea that its triggers open the menu in.
export function TriggerMenuTextarea(props: TextareaComponentProps) {
  const c = useContext(triggerMenu);
  const own = triggerMenuField(c, false);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <Textarea {...merged()} />;
}

// The same in a single line: an Input.
export function TriggerMenuInput(props: InputComponentProps) {
  const c = useContext(triggerMenu);
  const own = triggerMenuField(c, true);
  const merged = createMemo(() => latest(() => mergeProps({ ...own(), autocomplete: "off" }, props)));
  return <Input {...merged()} />;
}

// The same in a TokenInput, where an item inserts a token.
export function TriggerMenuTokenInput(props: TokenInputProps) {
  const c = useContext(triggerMenu);
  const own = triggerMenuField(c, false);
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <TokenInput {...merged()} />;
}

export type TriggerMenuPopupProps = DivProps & PlacementProps;

// The popup, a native `popover` at the trigger. The element before it is where the trigger is, laid over the field in
// CSS, so the popup follows the page when it scrolls.
export function TriggerMenuPopup(props: TriggerMenuPopupProps) {
  const c = useContext(triggerMenu);
  const setTrigger = createMemo(() => c().popover.setTrigger);
  const mounted = createMemo(() => c().mounted);
  const setPopup = createMemo(() => c().setPopup);
  const popover = createMemo(() => c().popover);
  const anchorName = createMemo(() => c().anchorName);
  const x = createMemo(() => c().x);
  const y = createMemo(() => c().y);
  const height = createMemo(() => c().height);
  const own = popoverPopupProps(
    popover,
    "manual",
    () => props,
    () => "bottom",
    "start",
  );
  const merged = createMemo(() =>
    latest(() =>
      mergePropsExcept(mergeProps(own(), { ref: setPopup() }), props, [
        "side",
        "align",
        "sideOffset",
        "alignOffset",
      ]),
    ),
  );
  return (
    <>
      <span
        ref={untrack(() => setTrigger())}
        aria-hidden="true"
        style={{
          position: "fixed",
          "position-anchor": anchorName(),
          left: `calc(anchor(left) + ${x()}px)`,
          top: `calc(anchor(top) + ${y()}px)`,
          height: `${height()}px`,
          "pointer-events": "none",
        }}
      />
      <div {...merged()}>
        <Show when={mounted()}>
          <Loading fallback={null}>{props.children}</Loading>
        </Show>
      </div>
    </>
  );
}

export type TriggerMenuListProps = {
  // Which trigger it is for. Leave it out when there is one.
  trigger?: string;
} & DivProps;

// The items of one trigger. Name it with `aria-label`.
export function TriggerMenuList(props: TriggerMenuListProps) {
  const c = useContext(triggerMenu);
  const isCurrent = createMemo(() => (latest(() => props.trigger) ?? c().char) === c().char);
  const listId = createMemo(() => c().listId);
  const isLoading = createMemo(() => c().loading);
  const mounted = createOnce(isCurrent);
  const rest = omit(props, "trigger");
  const own = createMemo(() => ({
    id: isCurrent() ? listId() : undefined,
    role: "listbox",
    hidden: isCurrent() ? undefined : true,
    "aria-busy": isLoading() ? "true" : undefined,
    "data-loading": isLoading() ? "" : undefined,
    "data-bisque-closed": isCurrent() ? undefined : "",
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return (
    <div {...merged()}>
      <Show when={mounted()}>{props.children}</Show>
    </div>
  );
}

export type TriggerMenuItemProps = {
  // What `onInsert` is called with.
  value: string;
  // What is searched and inserted, when it isn't the text shown.
  label?: string;
  // More words that find it.
  keywords?: string[];
  // The text to insert, instead of the trigger, the label and a space. "" only takes the trigger away, for an item
  // that does something.
  insert?: string;
  disabled?: boolean;
} & Omit<DivProps, "value" | "disabled">;

// One suggestion. Enter and Tab press it, so an `onClick` here runs for them too.
export function TriggerMenuItem(props: TriggerMenuItemProps) {
  const press = action(function* (
    event: MouseEvent & { currentTarget: HTMLElement },
  ): Generator<unknown, void, any> {
    if (!isDisabled()) {
      c().choose(props.value, props.label ?? elementText(event.currentTarget), props.insert);
    }
  });
  const c = useContext(triggerMenu);
  const keywords = createMemo(() => props.keywords);
  const rest = omit(props, "value", "label", "keywords", "insert", "disabled");
  const isDisabled = createMemo(() => latest(() => (props.disabled === undefined ? false : props.disabled)));
  const own = createMemo(() => ({
    role: "option",
    "aria-selected": "false",
    "aria-disabled": isDisabled() ? "true" : undefined,
    "data-bisque-item": "",
    "data-value": props.value,
    "data-label": props.label,
    "data-keywords": keywords() === undefined ? undefined : keywords()!.join("\n"),
    "data-disabled": isDisabled() ? "" : undefined,
    onClick: press,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), withoutHandlers(rest, isDisabled()))));
  return <div {...merged()}>{props.children}</div>;
}

export type TriggerMenuGroupContext = { labelId: string };

export const triggerMenuGroup = createContext<Accessor<TriggerMenuGroupContext>>();

// Groups items under a label. Hidden while none of them match.
export function TriggerMenuGroup(props: DivProps) {
  const labelId = createId("trigger-menu-group");
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "group", "aria-labelledby": labelId, "data-bisque-group": "" }, props)),
  );
  return (
    <TriggerMenuGroupProvider value={createMemo(() => ({ labelId: labelId }))}>
      <div {...merged()}>{props.children}</div>
    </TriggerMenuGroupProvider>
  );
}

export function TriggerMenuGroupLabel(props: DivProps) {
  const rest = omit(props, "children");
  const group = useContext(triggerMenuGroup);
  const merged = createMemo(() => latest(() => mergeProps({ id: group().labelId }, rest)));
  return <div {...merged()}>{props.children}</div>;
}

// Its children show while no item matches. With it the popup stays open then; without it the popup closes. Place it
// beside the lists, not in one.
export function TriggerMenuEmpty(props: DivProps) {
  const c = useContext(triggerMenu);
  const setHasEmpty = createMemo(() => c().setHasEmpty);
  const isEmpty = createMemo(() => c().count === 0 && !c().loading);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "status", "data-empty": isEmpty() ? "" : undefined }, props)),
  );
  watch(
    () => [],
    () => {
      setHasEmpty()(true);
      return () => {
        setHasEmpty()(false);
      };
    },
  );
  return (
    <div {...merged()}>
      <Show when={isEmpty()}>{props.children}</Show>
    </div>
  );
}

// What screen readers hear while the popup shows, such as how many suggestions there are: a text field doesn't say
// that it has a popup. Place it beside the field, not in the popup.
export function TriggerMenuStatus(props: DivProps) {
  const c = useContext(triggerMenu);
  const shown = createMemo(() => c().shown);
  const merged = createMemo(() => latest(() => mergeProps({ role: "status" }, props)));
  return (
    <div {...merged()}>
      <Show when={shown()}>{props.children}</Show>
    </div>
  );
}

export type TriggerMenuButtonProps = {
  // The trigger it types.
  trigger: string;
} & ButtonProps;

// A button that types a trigger at the caret, which opens its menu.
export function TriggerMenuButton(props: TriggerMenuButtonProps) {
  const press = action(function* (): Generator<unknown, void, any> {
    c().start(props.trigger);
  });
  const rest = omit(props, "trigger", "children");
  const c = useContext(triggerMenu);
  const merged = createMemo(() =>
    mergeProps({ type: "button", "aria-haspopup": "listbox", onClick: press }, rest),
  );
  return <button {...merged()}>{props.children}</button>;
}

// A context is its own provider. These are names JSX takes for a component.
const TriggerMenuProvider = triggerMenu;
const TriggerMenuGroupProvider = triggerMenuGroup;
