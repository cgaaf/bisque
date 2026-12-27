// A list of options searched from a text field that keeps focus: a command menu, the suggestions after an `@`.
// `../option-list.d.rx` declares how `.rx` may call it.
//
// The page is the registry, as in ./roving.ts, and it is also where the state is: filtering hides options, and the
// highlight is an attribute of one, both written here. An option that was told by the component whether it matches
// and whether it is highlighted would be asked again on every keystroke and every arrow key; here a key touches two
// options, and typing creates and removes nothing.
//
// An option has `data-bisque-item` and `data-value`, and may have `data-label` (what is searched, instead of its
// text), `data-keywords` (one a line) and `data-disabled`. A group has `data-bisque-group` and is hidden while none
// of its options match; a separator has `data-bisque-separator` and shows while nothing is searched. Options inside
// `data-bisque-closed`, a page of a command menu that isn't the current one, don't count.
import { createEffect, createSignal, untrack, type Accessor } from "solid-js";
import { foldText, matchText, type FoldedText, type TextFilter } from "./text-match.ts";

type MaybeElement = HTMLElement | undefined;

export type OptionListOptions = {
  filter: TextFilter;
  /** Whether the best match is highlighted by itself. */
  autoHighlight: boolean;
  /** Whether the arrow keys go from the last option to the first. */
  loop: boolean;
  /**
   * Whether assistive technology is told of the highlight only once a person moves it: in a text someone writes, it
   * would otherwise talk over what they type.
   */
  quiet: boolean;
};

export type OptionListKeys = {
  /** Moves the highlight, or presses the highlighted option on Enter. Whether the key was used. */
  press: (event: KeyboardEvent) => boolean;
  /** Presses the highlighted option. Whether there was one. */
  choose: () => boolean;
  /** Presses the option with this value, also one that a search or another page hides. */
  run: (value: string) => void;
};

const ITEM = "[data-bisque-item]";
const HIGHLIGHTED = "data-highlighted";

/** The matched text of every such list, for `::highlight(bisque-match)`. */
let marks: Highlight | undefined;
function matchedText(): Highlight {
  if (!marks) {
    marks = new Highlight();
    CSS.highlights.set("bisque-match", marks);
  }
  return marks;
}

let ids = 0;

/** What an option is searched by. `nodes` are the texts that make up its label, when that is what it shows. */
type Label = { text: FoldedText; keywords: FoldedText[]; nodes: Text[] };

function readLabel(item: HTMLElement): Label {
  const given = item.getAttribute("data-label");
  const nodes: Text[] = [];
  if (given === null) {
    const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      // Not a shortcut's keys or an icon.
      if (!node.parentElement?.closest("[aria-hidden=true]")) nodes.push(node);
    }
  }
  return {
    text: foldText(given ?? nodes.map((node) => node.data).join("")),
    keywords: (item.getAttribute("data-keywords") ?? "").split("\n").filter(Boolean).map(foldText),
    nodes,
  };
}

/** Focus stays in the field when an option is pressed. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

function rangesIn(nodes: Text[], [start, end]: [number, number]): Range[] {
  const ranges: Range[] = [];
  let at = 0;
  for (const node of nodes) {
    const from = Math.max(start - at, 0);
    const to = Math.min(end - at, node.length);
    if (from < to) {
      const range = new Range();
      range.setStart(node, from);
      range.setEnd(node, to);
      ranges.push(range);
    }
    at += node.length;
  }
  return ranges;
}

/** An app's `display: flex` would win over the browser's own rule for `hidden`. */
let styled = false;
function hideHidden(): void {
  if (styled) return;
  styled = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    ":is([data-bisque-item], [data-bisque-group], [data-bisque-separator], [data-bisque-closed])[hidden] { display: none !important; }",
  );
  document.adoptedStyleSheets.push(sheet);
}

/**
 * Filters the options of `list` by `query` and moves a highlight among them from `field`. Returns how many options
 * match, and the keys. `onHighlight` is told the value of the highlighted option when it changes.
 */
export function createOptionList(
  field: Accessor<MaybeElement>,
  list: Accessor<MaybeElement>,
  query: Accessor<string>,
  options: Accessor<OptionListOptions>,
  onHighlight: (value: string | undefined) => void,
): [Accessor<number>, OptionListKeys] {
  const [count, setCount] = createSignal(0);
  let labels = new WeakMap<HTMLElement, Label>();
  let marked: Range[] = [];
  let active: MaybeElement;
  let activeValue: string | undefined;
  /** Whether a person put the highlight where it is, and not `autoHighlight`. */
  let moved = false;

  const element = () => untrack(list);
  const current = () => untrack(options);
  const items = () =>
    [...(element()?.querySelectorAll<HTMLElement>(ITEM) ?? [])].filter(
      (item) => !item.closest("[data-bisque-closed]"),
    );
  const choices = () => items().filter((item) => !item.hidden && !item.hasAttribute("data-disabled"));

  function highlight(next: MaybeElement, byPerson: boolean): void {
    moved = byPerson && next !== undefined;
    if (next !== active) {
      active?.removeAttribute(HIGHLIGHTED);
      active?.setAttribute("aria-selected", "false");
      next?.setAttribute(HIGHLIGHTED, "");
      next?.setAttribute("aria-selected", "true");
      active = next;
    }
    if (next && !next.id) next.id = `bisque-option-${++ids}`;
    const input = untrack(field);
    if (next && (moved || !current().quiet)) input?.setAttribute("aria-activedescendant", next.id);
    else input?.removeAttribute("aria-activedescendant");
    const value = next?.getAttribute("data-value") ?? undefined;
    if (value === activeValue) return;
    activeValue = value;
    onHighlight(value);
  }

  /** Shows what matches. The highlight starts over for a new search, and otherwise stays on its option's value. */
  function filter(startOver: boolean): void {
    const root = element();
    if (!root) return;
    const text = untrack(query);
    const { filter: how, autoHighlight } = current();
    let matches = 0;
    let best: { item: HTMLElement; score: number } | undefined;
    const ranges: Range[] = [];
    for (const item of items()) {
      let label = labels.get(item);
      if (!label) labels.set(item, (label = readLabel(item)));
      const match = matchText(label.text, text, how);
      // A keyword counts for less than the same match in the label.
      const other = label.keywords.map((keyword) => (matchText(keyword, text, how)?.score ?? -1) * 0.9);
      const score = Math.max(match?.score ?? -1, ...other);
      item.hidden = score < 0;
      if (score < 0) continue;
      matches++;
      if (match) for (const range of match.ranges) ranges.push(...rangesIn(label.nodes, range));
      if ((!best || score > best.score) && !item.hasAttribute("data-disabled")) best = { item, score };
    }
    for (const group of root.querySelectorAll<HTMLElement>("[data-bisque-group]"))
      group.hidden = group.querySelector(`${ITEM}:not([hidden])`) === null;
    for (const separator of root.querySelectorAll<HTMLElement>("[data-bisque-separator]"))
      separator.hidden = text.trim() !== "";

    if (marked.length > 0 || ranges.length > 0) {
      const highlights = matchedText();
      for (const range of marked) highlights.delete(range);
      for (const range of ranges) highlights.add(range);
      marked = ranges;
    }

    const kept =
      startOver || !moved
        ? undefined
        : choices().find((item) => item.getAttribute("data-value") === activeValue);
    const before = active;
    highlight(kept ?? (autoHighlight ? best?.item : undefined), kept !== undefined);
    // Only for someone who is searching: a list further down a page doesn't scroll the page to itself.
    if ((startOver || active !== before) && untrack(field)?.matches(":focus"))
      active?.scrollIntoView({ block: "nearest" });
    setCount(matches);
  }

  function move(step: 1 | -1): void {
    const all = choices();
    if (all.length === 0) return;
    const index = active ? all.indexOf(active) : -1;
    const next = index === -1 ? (step === 1 ? 0 : all.length - 1) : index + step;
    const at = current().loop
      ? (next + all.length) % all.length
      : Math.min(Math.max(next, 0), all.length - 1);
    highlight(all[at], true);
    all[at].scrollIntoView({ block: "nearest" });
  }

  function choose(): boolean {
    // Still an option to press: a new answer from a server may have changed it since.
    if (!active || !choices().includes(active)) return false;
    active.click();
    return true;
  }

  function onPointerMove(event: PointerEvent): void {
    const item = (event.target as HTMLElement).closest<HTMLElement>(ITEM);
    if (item && item !== active && !item.hasAttribute("data-disabled")) highlight(item, true);
  }

  createEffect(
    () => list(),
    (root) => {
      if (!root) return;
      hideHidden();
      labels = new WeakMap();
      let live = true;
      // Outside the flush that added the options: what reads the count then runs once.
      queueMicrotask(() => {
        if (live) filter(false);
      });
      const observer = new MutationObserver(() => {
        labels = new WeakMap();
        filter(false);
      });
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter: ["data-value", "data-label", "data-keywords", "data-disabled", "data-bisque-closed"],
      });
      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("mousedown", keepFocus);
      return () => {
        live = false;
        observer.disconnect();
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("mousedown", keepFocus);
        for (const range of marked) marks?.delete(range);
        marked = [];
        highlight(undefined, false);
      };
    },
  );
  createEffect(
    () => query(),
    () => {
      queueMicrotask(() => filter(true));
    },
    { defer: true },
  );

  const keys: OptionListKeys = {
    press: (event) => {
      // 229 is WebKit's Enter that confirms a composition: it comes after `compositionend`.
      if (event.isComposing || event.keyCode === 229) return false;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") move(event.key === "ArrowDown" ? 1 : -1);
      else if (event.key !== "Enter" || !choose()) return false;
      event.preventDefault();
      return true;
    },
    choose,
    run: (value) =>
      element()
        ?.querySelector<HTMLElement>(`${ITEM}[data-value="${CSS.escape(value)}"]`)
        ?.click(),
  };
  return [count, keys];
}
