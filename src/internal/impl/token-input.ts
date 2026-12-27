// A text with tokens in it: an element with `contenteditable="plaintext-only"`, where the browser does the typing, the
// line breaks, the caret, pasting and undo. A token is an element in it that isn't editable, which every engine moves
// past and deletes as one. The page is the state, and `../token-input.d.rx` declares how `.rx` may call it.
import { createEffect, type Accessor } from "solid-js";
import { caretIn, editorOf, insertContent, placeCaret, textAround, tokenElement } from "./text-editor.ts";
import { formatTokens, parseTokens, type Token } from "./token-text.ts";

export type { Token } from "./token-text.ts";
export { formatToken, formatTokens, parseTokens } from "./token-text.ts";

type MaybeElement = HTMLElement | undefined;

const isToken = (node: Node): node is HTMLElement => node instanceof HTMLElement && "token" in node.dataset;

function contentOf(parent: Node): (string | Token)[] {
  const content: (string | Token)[] = [];
  for (const node of parent.childNodes) {
    if (isToken(node))
      content.push({
        type: node.dataset.token!,
        value: node.dataset.value ?? "",
        label: node.textContent ?? "",
      });
    else {
      const text = node.nodeName === "BR" ? "\n" : (node.textContent ?? "");
      const last = content.at(-1);
      if (typeof last === "string") content[content.length - 1] = last + text;
      else if (text !== "") content.push(text);
    }
  }
  return content;
}

/** The value. A line break at the end is there twice, or as a `<br>`, for the empty line after it to have a height. */
function read(element: HTMLElement): string {
  const content = contentOf(element);
  const last = content.at(-1);
  if (typeof last === "string" && last.endsWith("\n")) content[content.length - 1] = last.slice(0, -1);
  return formatTokens(content);
}

/** The caret stays after what is before it, or else before what is after it: an owner may change what is typed. */
function write(element: HTMLElement, value: string): void {
  const around = textAround(element);
  const nodes = parseTokens(value).map((piece) => (typeof piece === "string" ? piece : tokenElement(piece)));
  element.replaceChildren(...nodes, ...(value.endsWith("\n") ? ["\n"] : []));
  if (!around) return;
  const [before, after] = around;
  placeCaret(element, 0);
  const text = textAround(element)![0];
  placeCaret(element, text.startsWith(before) ? text.length - before.length : after.length);
}

/** What is selected, if there are tokens in it. */
const readSelection = (element: HTMLElement): string | undefined => {
  const selection = getSelection();
  if (!selection || selection.isCollapsed || !element.contains(selection.anchorNode)) return undefined;
  const content = contentOf(selection.getRangeAt(0).cloneContents());
  return content.every((piece) => typeof piece === "string") ? undefined : formatTokens(content);
};

/**
 * Shows `value` in `element`, and tells `onChange` the text after each edit. A value that comes from outside replaces
 * the content, and what could be undone with it.
 */
export function createTokenInput(
  element: Accessor<MaybeElement>,
  value: Accessor<string>,
  onChange: (value: string) => void,
): void {
  // What was told and hasn't come back as the value yet. An owner that answers late (a change held by a request) gives
  // a text from a few letters ago, and writing that would take the letters since away.
  let told: string[] = [];
  createEffect(
    () => [element(), value()] as const,
    ([el, text]) => {
      if (!el) return;
      const same = read(el) === text;
      if (!same && told.includes(text)) return;
      told = [];
      if (!same) write(el, text);
    },
  );
  createEffect(
    () => element(),
    (el) => {
      if (!el) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      const editable = () => el.isContentEditable;

      el.addEventListener(
        "input",
        () => {
          // WebKit drops the attribute from what is inserted, also when it does that again.
          for (const token of el.querySelectorAll<HTMLElement>("[data-token]"))
            token.contentEditable = "false";
          const text = read(el);
          told.push(text);
          onChange(text);
        },
        { signal },
      );
      const copy = (event: ClipboardEvent) => {
        const text = readSelection(el);
        if (text === undefined || (event.type === "cut" && !editable())) return;
        event.preventDefault();
        event.clipboardData?.setData("text/plain", text);
        if (event.type === "cut") document.execCommand("delete");
      };
      el.addEventListener("copy", copy, { signal });
      el.addEventListener("cut", copy, { signal });
      // The browser would drop a token as plain text.
      el.addEventListener(
        "dragstart",
        (event) => {
          if (readSelection(el) !== undefined) event.preventDefault();
        },
        { signal },
      );
      el.addEventListener(
        "paste",
        (event) => {
          const content = parseTokens(event.clipboardData?.getData("text/plain") ?? "");
          // Plain text is the browser's to paste.
          if (!editable() || content.every((piece) => typeof piece === "string")) return;
          event.preventDefault();
          insertContent(el, content);
        },
        { signal },
      );
      // A press on a token puts the caret in it, where nothing can be typed.
      const leaveToken = () => {
        const token = caretIn(el)?.startContainer.parentElement?.closest("[data-token]");
        if (token?.parentNode)
          getSelection()!.collapse(token.parentNode, [...token.parentNode.childNodes].indexOf(token) + 1);
      };
      document.addEventListener("selectionchange", leaveToken, { signal });
      // A label focuses only the browser's own controls.
      const label = (event: MouseEvent) => {
        if (el.id !== "" && (event.target as Element).closest("label")?.htmlFor === el.id) el.focus();
      };
      document.addEventListener("click", label, { signal });
      return () => listeners.abort();
    },
  );
}

/** Puts a token at the caret of a TokenInput's element, or at its end, with a space after it. Undo takes it back. */
export function insertToken(element: HTMLElement, token: Token): void {
  if (!element.contains(document.activeElement)) {
    element.focus();
    getSelection()!.selectAllChildren(element);
    getSelection()!.collapseToEnd();
  }
  const editor = editorOf(element);
  editor.leaveSelection();
  editor.replace(0, /^\s/.test(editor.after()) ? "" : " ", token);
}
