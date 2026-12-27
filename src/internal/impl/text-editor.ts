// Reading and replacing the text around the caret, in a text field or in a token input: one editor for both, so that
// the suggestions after an `@` don't know which one they are in.
//
// Replacing goes through `document.execCommand`. It is deprecated and has no successor, and it is the one way to
// change a text and keep the browser's own undo: every engine has it.

import type { Token } from "./token-text.ts";

export type TextEditor = {
  /** The text before the caret, or undefined without one: no focus, or a selection. A token reads as U+FFFC. */
  before: () => string | undefined;
  /** The character after the caret. */
  after: () => string;
  /** Puts the caret at the end of what is selected. */
  leaveSelection: () => void;
  /** Where the character `back` places before the caret is, from the corner of the element's border box. */
  boxAt: (back: number) => { x: number; y: number; height: number };
  /**
   * Puts `content` in the place of the `back` characters before the caret, as one step to undo. A `token` goes before
   * it where the field takes tokens, and is left out where it doesn't. Focus may be elsewhere by then, such as in a
   * dialog that an item opened: commands go where focus is, so the text is written then, which can't be undone.
   */
  replace: (back: number, content: string, token?: Token) => void;
  /** Whether the field takes tokens. */
  tokens: boolean;
};

type TextField = HTMLInputElement | HTMLTextAreaElement;

const insertText = (text: string) =>
  text === "" ? document.execCommand("delete") : document.execCommand("insertText", false, text);

/** Says that the text changed, as the browser does when it is typed. */
const tellInput = (element: HTMLElement) => element.dispatchEvent(new InputEvent("input", { bubbles: true }));

/** What the text before the caret is laid out by. */
const LAYOUT = [
  "direction",
  "font",
  "font-kerning",
  "font-feature-settings",
  "font-variation-settings",
  "letter-spacing",
  "line-height",
  "padding",
  "tab-size",
  "text-align",
  "text-indent",
  "text-transform",
  "word-break",
  "word-spacing",
  "overflow-wrap",
];

/** The browser doesn't say where the caret of a field is, so the same text is laid out in a copy of it. */
function boxInField(field: TextField, index: number): { x: number; y: number; height: number } {
  const oneLine = field instanceof HTMLInputElement;
  const style = getComputedStyle(field);
  const copy = document.createElement("div");
  for (const name of LAYOUT) copy.style.setProperty(name, style.getPropertyValue(name));
  Object.assign(copy.style, {
    position: "fixed",
    visibility: "hidden",
    boxSizing: "border-box",
    // Without the field's scrollbar.
    width: `${field.clientWidth}px`,
    whiteSpace: oneLine ? "pre" : "pre-wrap",
  });
  const mark = document.createElement("span");
  // The word goes on, so it breaks to the next line where the field's does.
  mark.textContent = field.value.slice(index) || ".";
  copy.append(field.value.slice(0, index), mark);
  document.body.append(copy);
  const start = mark.getClientRects()[0];
  const corner = copy.getBoundingClientRect();
  const x = start.left - corner.left + field.clientLeft - field.scrollLeft;
  const y = start.top - corner.top + field.clientTop - field.scrollTop;
  const { height } = start;
  copy.remove();
  // An input centres its line.
  return oneLine ? { x, y: 0, height: field.offsetHeight } : { x, y, height };
}

function fieldEditor(field: TextField): TextEditor {
  const caret = () => field.selectionStart ?? 0;
  return {
    before: () =>
      document.activeElement === field && field.selectionStart === field.selectionEnd
        ? field.value.slice(0, caret())
        : undefined,
    after: () => field.value.charAt(caret()),
    tokens: false,
    leaveSelection: () => field.setSelectionRange(field.selectionEnd, field.selectionEnd),
    boxAt: (back) => boxInField(field, caret() - back),
    replace: (back, content) => {
      if (document.activeElement === field) {
        field.setSelectionRange(caret() - back, caret());
        insertText(content);
      } else {
        field.setRangeText(content, caret() - back, caret(), "end");
        tellInput(field);
      }
    },
  };
}

const TOKEN = "[data-token]";

export function tokenElement({ type, value, label }: Token): HTMLElement {
  const element = document.createElement("span");
  element.dataset.token = type;
  element.dataset.value = value;
  element.contentEditable = "false";
  element.textContent = label;
  return element;
}

/** The caret as a place between nodes or in a text, if it is in `element`. */
export function caretIn(element: HTMLElement): Range | undefined {
  const selection = getSelection();
  if (!selection?.isCollapsed || !element.contains(selection.anchorNode)) return undefined;
  return selection.getRangeAt(0);
}

/**
 * Writes `content` over the selection of an element whose text is plain. Its tokens are elements, which the browser
 * inserts only where rich text may be written, so it is that for a moment. Undo knows nothing of the attribute.
 */
export function insertContent(element: HTMLElement, content: readonly (string | Token)[]): void {
  if (!element.isContentEditable) return;
  const holder = document.createElement("div");
  holder.append(...content.map((piece) => (typeof piece === "string" ? piece : tokenElement(piece))));
  element.contentEditable = "true";
  document.execCommand("insertHTML", false, holder.innerHTML);
  element.contentEditable = "plaintext-only";
  const caret = caretIn(element);
  // Chrome leaves the caret in a token that comes last.
  const token = caret?.startContainer.parentElement?.closest(TOKEN);
  if (token) getSelection()!.collapse(token.parentNode, [...token.parentNode!.childNodes].indexOf(token) + 1);
}

/** The text of a token input before and after the caret, if it is in it. A token reads as U+FFFC. */
export function textAround(element: HTMLElement): [before: string, after: string] | undefined {
  const { before, textAfter } = contentEditor(element);
  const text = before();
  return text === undefined ? undefined : [text, textAfter()!];
}

/** Puts the caret so that `length` characters are after it. */
export function placeCaret(element: HTMLElement, length: number): void {
  let index = element.childNodes.length;
  for (; index > 0; index--) {
    const node = element.childNodes[index - 1];
    const size = node.nodeType === Node.TEXT_NODE ? node.textContent!.length : 1;
    if (length === 0) break;
    if (length < size) return getSelection()!.collapse(node, size - length);
    length -= size;
  }
  getSelection()!.collapse(element, index);
}

/** The place `back` characters before the caret, with no token in between. */
function startOf(element: HTMLElement, caret: Range, back: number): [Node, number] {
  let node: Node | null = caret.startContainer;
  let offset = caret.startOffset;
  if (node.nodeType !== Node.TEXT_NODE) {
    node = node.childNodes[offset - 1] ?? null;
    offset = node?.textContent?.length ?? 0;
  }
  while (node && back > offset) {
    back -= offset;
    node = node.previousSibling;
    offset = node?.textContent?.length ?? 0;
  }
  return node ? [node, offset - back] : [element, 0];
}

/** Where the caret of each token input was last seen: it goes with focus, and a field's doesn't. */
const carets = new WeakMap<HTMLElement, Range>();

function contentEditor(element: HTMLElement): TextEditor & { textAfter: () => string | undefined } {
  const read = (from: "before" | "after") => {
    const caret = caretIn(element);
    if (!caret || document.activeElement !== element) return undefined;
    const range = document.createRange();
    range.selectNodeContents(element);
    carets.set(element, caret.cloneRange());
    if (from === "before") range.setEnd(caret.startContainer, caret.startOffset);
    else range.setStart(caret.startContainer, caret.startOffset);
    const content = range.cloneContents();
    for (const token of content.querySelectorAll(TOKEN)) token.replaceWith("\uFFFC");
    for (const line of content.querySelectorAll("br")) line.replaceWith("\n");
    return content.textContent ?? "";
  };
  return {
    before: () => read("before"),
    after: () => read("after")?.[0] ?? "",
    textAfter: () => read("after"),
    tokens: true,
    leaveSelection: () => {
      const selection = getSelection();
      if (selection && element.contains(selection.anchorNode)) selection.collapseToEnd();
    },
    boxAt: (back) => {
      const range = document.createRange();
      const [node, offset] = startOf(element, caretIn(element)!, back);
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      const box = range.getBoundingClientRect();
      const corner = element.getBoundingClientRect();
      return { x: box.left - corner.left, y: box.top - corner.top, height: box.height };
    },
    replace: (back, content, token) => {
      const isFocused = document.activeElement === element;
      const caret = isFocused ? caretIn(element) : carets.get(element);
      if (!caret) return;
      const { startContainer, startOffset } = caret;
      const [node, offset] = startOf(element, caret, back);
      if (!isFocused) {
        caret.setStart(node, offset);
        caret.deleteContents();
        const added = document.createDocumentFragment();
        added.append(...(token ? [tokenElement(token)] : []), content);
        caret.insertNode(added);
        tellInput(element);
        return;
      }
      if (back > 0) getSelection()!.setBaseAndExtent(node, offset, startContainer, startOffset);
      if (token) insertContent(element, content === "" ? [token] : [token, content]);
      else insertText(content);
    },
  };
}

/** The editor of a text field, or of a token input. */
export const editorOf = (element: HTMLElement): TextEditor =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
    ? fieldEditor(element)
    : contentEditor(element);
