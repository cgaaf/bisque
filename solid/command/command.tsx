// Generated from src/command/command.rx: change that.

// A field over a list of actions: a command palette, a menu that can be searched. It is a combobox whose list is
// always open: focus stays in the field, and `aria-activedescendant` names the highlighted command. It has no popup
// of its own, so put it in a Dialog or a Popover for one.
//
// The filtering and the highlight are written to the page by createOptionList, not by the parts: see there.
import {
  Show,
  action,
  createContext,
  createMemo,
  createSignal,
  omit,
  onFlush,
  untrack,
  useContext,
  type Accessor,
} from "solid-js";
import { latest } from "../watch.ts";
import {
  mergeProps,
  withoutHandlers,
  createId,
  createRef,
  createSafeProps,
  guardProps,
} from "../../src/internal/impl/props.ts";
import { createOptionList } from "../../src/internal/impl/option-list.ts";
import { createInputValue } from "../../src/internal/impl/listbox.ts";
import { focusElement } from "../internal/dom.ts";
import { createShortcut } from "../primitives/shortcut.tsx";
import { type DivProps, type InputProps, type KbdProps } from "../types.tsx";

// "fuzzy": the letters in order, not necessarily together. A function returns whether a label matches, or a score,
// where 0 is no match and the highest is highlighted. `false`: all match, for results that a server has filtered.
export type CommandFilter =
  | "fuzzy"
  | "contains"
  | "startsWith"
  | false
  | ((label: string, query: string) => boolean | number);

export type CommandContext = {
  root: HTMLElement | undefined;
  inputId: string;
  listId: string;
  query: string;
  // How many commands match.
  count: number;
  // The current page; undefined for the first.
  page: string | undefined;
  loading: boolean;
  setInput: (element: HTMLInputElement) => void;
  setList: (element: HTMLElement) => void;
  search: (text: string) => void;
  keyDown: (event: KeyboardEvent) => void;
  // Presses a command, also one that the search or another page hides.
  run: (value: string) => void;
  // What a press on a command does.
  choose: (value: string, page: string | undefined) => void;
  // Opens a page, and goes back to the one before it with what was searched there.
  open: (page: string) => void;
  back: () => void;
};

export const command = createContext<Accessor<CommandContext>>();

export type CommandRootProps = {
  // Called with the value of the command that ran: by Enter, a press or its shortcut. Not for one that opens a page.
  onAction?: (value: string) => void;
  // The text searched for.
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  // The pages that are open, the current one last.
  pages?: string[];
  defaultPages?: string[];
  onPagesChange?: (pages: string[]) => void;
  // Called with the value of the highlighted command.
  onHighlightChange?: (value: string | undefined) => void;
  // How the search narrows the commands. Default: "fuzzy".
  filter?: CommandFilter;
  // Highlight the best match, so that Enter runs it. Default: true.
  autoHighlight?: boolean;
  // Whether the arrow keys go from the last command to the first. Default: true.
  loopFocus?: boolean;
  // Commands are on their way: CommandEmpty stays empty and the list is `aria-busy`.
  loading?: boolean;
} & DivProps;

export function CommandRoot(props: CommandRootProps) {
  // The app's handlers run in a change of their own, as in Combobox.
  const search = action(function* (text: string): Generator<unknown, void, any> {
    if (text === query()) {
      return;
    }
    setTyped(text);
    if (props.onQueryChange) {
      const report = props.onQueryChange;
      onFlush(() => {
        report(text);
      });
    }
  });
  const setPages = action(function* (next: string[]): Generator<unknown, void, any> {
    setOpened(next);
    if (props.onPagesChange) {
      const report = props.onPagesChange;
      onFlush(() => {
        report(next);
      });
    }
  });
  const open = action(function* (next: string): Generator<unknown, void, any> {
    setSearches([...(searches() ?? []), query()]);
    setPages([...pages(), next]);
    search("");
    focusElement(input());
  });
  const back = action(function* (): Generator<unknown, void, any> {
    if (pages().length === 0) {
      return;
    }
    const before = searches() ?? [];
    setSearches(before.slice(0, -1));
    setPages(pages().slice(0, -1));
    search(before.length > 0 ? before[before.length - 1] : "");
    focusElement(input());
  });
  const choose = action(function* (value: string, target: string | undefined): Generator<unknown, void, any> {
    if (target !== undefined) {
      open(target);
    } else {
      if (props.onAction) {
        const report = props.onAction;
        onFlush(() => {
          report(value);
        });
      }
    }
  });
  const highlighted = action(function* (value: string | undefined): Generator<unknown, void, any> {
    if (props.onHighlightChange) {
      const report = props.onHighlightChange;
      onFlush(() => {
        report(value);
      });
    }
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    if (keys.press(event) || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === "Escape" && query() !== "") {
      event.preventDefault();
      search("");
    } else {
      if (
        (event.key === "Escape" || (event.key === "Backspace" && !event.repeat)) &&
        query() === "" &&
        pages().length > 0
      ) {
        event.preventDefault();
        back();
      }
    }
  });
  const run = action(function* (value: string): Generator<unknown, void, any> {
    keys.run(value);
  });
  const writeRoot = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setRootSignal(element);
  });
  const writeInput = action(function* (element: HTMLInputElement): Generator<unknown, void, any> {
    setInputSignal(element);
  });
  const writeList = action(function* (element: HTMLElement): Generator<unknown, void, any> {
    setListSignal(element);
  });
  const [root, setRootSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [input, setInputSignal] = createSignal<HTMLInputElement | undefined>(undefined);
  const [list, setListSignal] = createSignal<HTMLElement | undefined>(undefined);
  const [typed, setTyped] = createSignal<string>(untrack(() => props.defaultQuery ?? ""));
  // Held as they are given, not seeded with a list: a list would be a store, which compares item by item.
  const initialPages = createMemo(() => untrack(() => [...(props.defaultPages ?? [])]));
  const [opened, setOpened] = createSignal<string[] | undefined>(undefined);
  // What was searched on each page before the current one.
  const [searches, setSearches] = createSignal<string[] | undefined>(undefined);
  // Often read from an answer that can fail: that is for the app's `errored` region to show, not for this root.
  const safe: CommandRootProps = createSafeProps();
  guardProps(
    () => safe,
    () => props,
    ["loading"],
    [],
  );
  const isLoading = createMemo(() => safe.loading ?? false);
  const query = createMemo(() => latest(() => props.query) ?? typed());
  const pages = createMemo(() => latest(() => props.pages) ?? opened() ?? initialPages());
  const page = createMemo<string | undefined>(() =>
    pages().length > 0 ? pages()[pages().length - 1] : undefined,
  );
  const inputId = createId("command-input");
  const listId = createId("command-list");
  const options = createMemo(() => ({
    filter: latest(() => props.filter) ?? "fuzzy",
    autoHighlight: latest(() => props.autoHighlight) ?? true,
    loop: latest(() => props.loopFocus) ?? true,
    quiet: false,
  }));
  const [count, keys] = createOptionList(input, list, query, options, highlighted);
  createInputValue(input, query);
  const setRoot = createRef(writeRoot);
  const setInput = createRef(writeInput);
  const setList = createRef(writeList);
  const rest = omit(
    props,
    "onAction",
    "query",
    "defaultQuery",
    "onQueryChange",
    "pages",
    "defaultPages",
    "onPagesChange",
    "onHighlightChange",
    "filter",
    "autoHighlight",
    "loopFocus",
    "loading",
  );
  const merged = createMemo(() =>
    latest(() => mergeProps({ "data-loading": isLoading() ? "" : undefined, ref: setRoot }, rest)),
  );
  return (
    <CommandProvider
      value={createMemo(() => ({
        root: root(),
        inputId: inputId,
        listId: listId,
        query: query(),
        count: count(),
        page: page(),
        loading: isLoading(),
        setInput: setInput,
        setList: setList,
        search: search,
        keyDown: keyDown,
        run: run,
        choose: choose,
        open: open,
        back: back,
      }))}
    >
      <div {...merged()}>{props.children}</div>
    </CommandProvider>
  );
}

// The search field. Name it with `aria-label` or a <label>: that names the list too.
export function CommandInput(props: InputProps) {
  const input = action(function* (
    event: InputEvent & { currentTarget: HTMLInputElement },
  ): Generator<unknown, void, any> {
    c().search(event.currentTarget.value);
  });
  const keyDown = action(function* (event: KeyboardEvent): Generator<unknown, void, any> {
    c().keyDown(event);
  });
  const c = useContext(command);
  const inputId = createMemo(() => c().inputId);
  const listId = createMemo(() => c().listId);
  const setInput = createMemo(() => c().setInput);
  const own = createMemo(() => ({
    id: inputId(),
    type: "text",
    role: "combobox",
    "aria-expanded": "true",
    "aria-controls": listId(),
    "aria-autocomplete": "list",
    autocomplete: "off",
    autocorrect: "off",
    spellcheck: "false",
    ref: setInput(),
    onInput: input,
    onKeyDown: keyDown,
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <input {...merged()} />;
}

export function CommandList(props: DivProps) {
  const c = useContext(command);
  const inputId = createMemo(() => c().inputId);
  const listId = createMemo(() => c().listId);
  const setList = createMemo(() => c().setList);
  const isLoading = createMemo(() => c().loading);
  const own = createMemo(() => ({
    id: listId(),
    role: "listbox",
    "aria-labelledby": inputId(),
    "aria-busy": isLoading() ? "true" : undefined,
    "data-loading": isLoading() ? "" : undefined,
    ref: setList(),
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), props)));
  return <div {...merged()}>{props.children}</div>;
}

export type CommandPageProps = {
  // What a command's `page` opens. Leave it out for the first page.
  value?: string;
} & DivProps;

// The commands of one page. The other pages stay in the document, hidden, so their shortcuts work.
export function CommandPage(props: CommandPageProps) {
  const c = useContext(command);
  const isCurrent = createMemo(() => c().page === latest(() => props.value));
  const rest = omit(props, "value");
  const own = createMemo(() => ({
    role: "presentation",
    hidden: isCurrent() ? undefined : true,
    "data-bisque-closed": isCurrent() ? undefined : "",
  }));
  const merged = createMemo(() => latest(() => mergeProps(own(), rest)));
  return <div {...merged()}>{props.children}</div>;
}

export type CommandItemProps = {
  // What `onAction` is called with.
  value: string;
  // What is searched, when it isn't the text shown.
  label?: string;
  // More words that find it.
  keywords?: string[];
  // A page to open instead of calling `onAction`.
  page?: string;
  // A keyboard shortcut that runs it, such as "mod+p", also while the search or another page hides it.
  shortcut?: string;
  // Its action is running: it can't be run again until that is over.
  pending?: boolean;
  disabled?: boolean;
} & Omit<DivProps, "value" | "disabled">;

export type CommandItemContext = { shortcut: string | undefined };

export const commandItem = createContext<Accessor<CommandItemContext | undefined>>(() => undefined);

// One command. Enter presses it, so an `onClick` here runs for Enter and the shortcut too.
export function CommandItem(props: CommandItemProps) {
  const press = action(function* (): Generator<unknown, void, any> {
    if (!isPending() && !isDisabled()) {
      c().choose(props.value, props.page);
    }
  });
  const runByKeys = action(function* (): Generator<unknown, void, any> {
    c().run(props.value);
  });
  const c = useContext(command);
  const keywords = createMemo(() => props.keywords);
  const shortcut = createMemo(() => props.shortcut);
  const rest = omit(props, "value", "label", "keywords", "page", "shortcut", "pending", "disabled");
  const isPending = createMemo(() => latest(() => (props.pending === undefined ? false : props.pending)));
  const isDisabled = createMemo(() => latest(() => (props.disabled === undefined ? false : props.disabled)));
  const root = createMemo(() => c().root);
  const keys = createShortcut(
    createMemo(() => latest(() => shortcut())),
    runByKeys,
    createMemo(() => ({ owner: root() })),
  );
  const own = createMemo(() => ({
    role: "option",
    "aria-selected": "false",
    "aria-disabled": isDisabled() || isPending() ? "true" : undefined,
    "aria-busy": isPending() ? "true" : undefined,
    "aria-keyshortcuts": shortcut() === undefined ? undefined : keys().aria,
    "data-bisque-item": "",
    "data-value": props.value,
    "data-label": props.label,
    "data-keywords": keywords() === undefined ? undefined : keywords()!.join("\n"),
    "data-disabled": isDisabled() ? "" : undefined,
    "data-pending": isPending() ? "" : undefined,
    onClick: press,
  }));
  const merged = createMemo(() =>
    latest(() => mergeProps(own(), withoutHandlers(rest, isDisabled() || isPending()))),
  );
  return (
    <CommandItemProvider
      value={createMemo(() => ({ shortcut: shortcut() === undefined ? undefined : keys().text }))}
    >
      <div {...merged()}>{props.children}</div>
    </CommandItemProvider>
  );
}

// The keys of its command's `shortcut`, as this platform writes them.
export function CommandShortcut(props: KbdProps) {
  const item = useContext(commandItem);
  const merged = createMemo(() => latest(() => mergeProps({ "aria-hidden": "true" }, props)));
  return <kbd {...merged()}>{item()?.shortcut}</kbd>;
}

export type CommandGroupContext = { labelId: string };

export const commandGroup = createContext<Accessor<CommandGroupContext>>();

// Groups commands under a label. Hidden while none of them match.
export function CommandGroup(props: DivProps) {
  const labelId = createId("command-group");
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "group", "aria-labelledby": labelId, "data-bisque-group": "" }, props)),
  );
  return (
    <CommandGroupProvider value={createMemo(() => ({ labelId: labelId }))}>
      <div {...merged()}>{props.children}</div>
    </CommandGroupProvider>
  );
}

export function CommandGroupLabel(props: DivProps) {
  const rest = omit(props, "children");
  const group = useContext(commandGroup);
  const merged = createMemo(() => latest(() => mergeProps({ id: group().labelId }, rest)));
  return <div {...merged()}>{props.children}</div>;
}

// A line between groups. Hidden during a search. A listbox may not hold a separator, so it is only a line.
export function CommandSeparator(props: DivProps) {
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "presentation", "data-bisque-separator": "" }, props)),
  );
  return <div {...merged()} />;
}

// Its children show while no command matches, and not while commands are `loading`. The element stays, so screen
// readers announce the change. Place it beside the list, not in it.
export function CommandEmpty(props: DivProps) {
  const c = useContext(command);
  const isEmpty = createMemo(() => c().count === 0 && !c().loading);
  const merged = createMemo(() =>
    latest(() => mergeProps({ role: "status", "data-empty": isEmpty() ? "" : undefined }, props)),
  );
  return (
    <div {...merged()}>
      <Show when={isEmpty()}>{props.children}</Show>
    </div>
  );
}

// A message about the list that screen readers announce, such as "Loading…".
export function CommandStatus(props: DivProps) {
  const rest = omit(props, "children");
  const merged = createMemo(() => latest(() => mergeProps({ role: "status" }, rest)));
  return <div {...merged()}>{props.children}</div>;
}

// A context is its own provider. These are names JSX takes for a component.
const CommandProvider = command;
const CommandItemProvider = commandItem;
const CommandGroupProvider = commandGroup;
