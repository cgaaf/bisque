// The menu that a trigger such as `@` opens while someone writes. `../trigger-menu.d.rx` declares how `.rx` may call
// it. It says what is being asked for and where; ./option-list.ts does the rest.
import { createEffect, createSignal, untrack, type Accessor } from "solid-js";
import { editorOf, type TextEditor } from "./text-editor.ts";
import type { Token } from "./token-text.ts";
import { findTrigger, type FoundTrigger, type Trigger } from "./trigger-match.ts";

type MaybeElement = HTMLElement | undefined;

export type TriggerMatch = {
  open: boolean;
  /** The trigger, and what is typed after it. They stay when it closes, for the menu that animates out. */
  char: string;
  query: string;
  /** The trigger's place, from the corner of the field's border box. */
  x: number;
  y: number;
  height: number;
};

export type TriggerMenuActions = {
  /** Closes the menu until another trigger is typed. */
  dismiss: () => void;
  /** Puts `text` in the place of the trigger and what is typed after it. `then` runs once it is there. */
  insert: (text: string, then: () => void) => void;
  /** Puts an item there: a token of `type` where the field takes tokens, else the trigger and the label. A space
   * follows it, unless there is one. */
  insertItem: (item: Token, then: () => void) => void;
  /** Types the trigger at the caret. */
  start: (char: string) => void;
};

/**
 * The menu's state is in the field's attributes, and a field whose attributes are written gets its `value` written
 * too. While the owner of that value hasn't answered yet, it is the text from before: what was typed would be lost, and
 * undo with it. So the menu changes in one step and the text in another.
 */
const afterwards = queueMicrotask;

const follows = ({ char, query }: FoundTrigger, name: string) =>
  /^(\s|$)/.test(`${char}${query}`.slice(name.length)) && `${char}${query}`.startsWith(name);

const NONE: TriggerMatch = { open: false, char: "", query: "", x: 0, y: 0, height: 0 };

/**
 * Follows what is typed in `field`. Only typing opens the menu: a caret that comes back to a name chosen earlier
 * doesn't. `onChange` is told the trigger and the query when they change, and undefined when the menu closes.
 */
export function createTriggerMatch(
  field: Accessor<MaybeElement>,
  triggers: Accessor<readonly Trigger[]>,
  onChange: (match: { char: string; query: string } | undefined) => void,
): [Accessor<TriggerMatch>, TriggerMenuActions] {
  const [match, setMatch] = createSignal(NONE);
  let current = NONE;
  /** Where the open trigger is in the text, and the one that was dismissed or answered. */
  let at = -1;
  let done = -1;
  /** The names that were put in the text, with their triggers: words after one don't search for it again. */
  const chosen: string[] = [];

  const write = (next: TriggerMatch) => {
    const before = current;
    current = next;
    setMatch(next);
    if (next.open && (!before.open || next.char !== before.char || next.query !== before.query))
      onChange({ char: next.char, query: next.query });
    else if (!next.open && before.open) onChange(undefined);
  };
  const close = () => {
    if (current.open) write({ ...current, open: false });
  };
  const update = (typed: boolean) => {
    const editor = editorOf(untrack(field)!);
    const text = editor.before();
    const found = text === undefined ? undefined : findTrigger(text, untrack(triggers));
    if (found?.start !== done) done = -1;
    const opens = typed && found !== undefined && !chosen.some((name) => follows(found, name));
    if (!found || found.start === done || !(opens || (current.open && found.start === at))) return close();
    at = found.start;
    const { char, query } = found;
    write({ open: true, char, query, ...editor.boxAt(char.length + query.length) });
  };

  const follow = () => {
    if (current.open) update(false);
  };

  createEffect(
    () => field(),
    (el) => {
      if (!el) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      const input = (event: Event) => {
        if (event.target === el) afterwards(() => update(true));
      };
      // On the document, after the field's own handler has kept its value.
      document.addEventListener("input", input, { signal });
      el.addEventListener("blur", close, { signal });
      el.addEventListener("scroll", follow, { signal });
      document.addEventListener("selectionchange", follow, { signal });
      return () => {
        listeners.abort();
        close();
      };
    },
  );

  const dismiss = () => {
    done = at;
    close();
  };
  const replace = (
    then: () => void,
    content: (editor: TextEditor, char: string) => [text: string, token?: Token],
  ) => {
    const { char, query, open } = current;
    if (!open) return;
    dismiss();
    afterwards(() => {
      const editor = editorOf(untrack(field)!);
      const [text, token] = content(editor, char);
      if (text.startsWith(char)) chosen.push(text.trimEnd());
      editor.replace(char.length + query.length, text, token);
      // Once the owner of the text has it.
      setTimeout(then);
    });
  };
  return [
    match,
    {
      dismiss,
      insert: (text, then) => replace(then, () => [text]),
      insertItem: (item, then) =>
        replace(then, (editor, char) => {
          const space = /^\s/.test(editor.after()) ? "" : " ";
          return editor.tokens ? [space, item] : [`${char}${item.label}${space}`];
        }),
      start: (char) => {
        const el = untrack(field);
        if (!el) return;
        el.focus();
        const editor = editorOf(el);
        editor.leaveSelection();
        const joined = !/(^|\s)$/.test(editor.before() ?? "");
        editor.replace(0, joined ? ` ${char}` : char);
      },
    },
  ];
}
