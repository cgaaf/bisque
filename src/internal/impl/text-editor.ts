// Reading and replacing the text around the caret, in a text field or in a token input: one editor for both, so that
// the suggestions after an `@` don't know which one they are in.
//
// Replacing goes through `document.execCommand`. It is deprecated and has no successor, and it is the one way to
// change a text and keep the browser's own undo: every engine has it.

/** A piece of a token input that is moved and deleted as one. */
export type Token = { type: string; value: string; label: string };

export type TextEditor = {
  /** The text before the caret, or undefined without one: no focus, or a selection. A token reads as U+FFFC. */
  before: () => string | undefined;
  /** The character after the caret. */
  after: () => string;
  /** Where the character `back` places before the caret is, from the corner of the element's border box. */
  boxAt: (back: number) => { x: number; y: number; height: number };
  /** Puts `content` in the place of the `back` characters before the caret, as one step to undo. */
  replace: (back: number, content: string, token?: Token) => void;
};

type TextField = HTMLInputElement | HTMLTextAreaElement;

const insertText = (text: string) =>
  text === "" ? document.execCommand("delete") : document.execCommand("insertText", false, text);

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
    boxAt: (back) => boxInField(field, caret() - back),
    replace: (back, content) => {
      field.setSelectionRange(caret() - back, caret());
      insertText(content);
    },
  };
}

/** The editor of a text field, or of an element with `contenteditable`. */
export function editorOf(element: HTMLElement): TextEditor {
  return fieldEditor(element as TextField);
}
