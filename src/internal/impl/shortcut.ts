// Keyboard shortcuts for a page: reading "mod+shift+k", matching it with a key press, and choosing which of the
// registered ones a press is for. `../shortcut.d.rx` declares how `.rx` may call it.
import { createEffect, untrack, type Accessor } from "solid-js";

export type ShortcutOptions = {
  /** Whether it runs while someone types in a field: `modifier` is only with Command, Control or Alt. */
  allowInInput?: boolean | "modifier";
  /** Whether it runs again while the keys are held. */
  repeat?: boolean;
  /** It runs only while focus is in this element, and before the page's own shortcuts. */
  within?: HTMLElement;
  /** What it belongs to: it rests while this isn't shown, and still runs in an open dialog that holds it. */
  owner?: HTMLElement;
  /** What it does, for a list of shortcuts. */
  description?: string;
};

type Combination = { key: string; ctrl: boolean; alt: boolean; shift: boolean; meta: boolean };

const isApple = () => typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform);

const KEYS: Record<string, string> = {
  esc: "escape",
  space: " ",
  plus: "+",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  return: "enter",
};

function readOne(text: string): Combination {
  const names = text.toLowerCase().split("+");
  const last = names.pop()!;
  const has = (...any: string[]) => names.some((name) => any.includes(name));
  return {
    key: KEYS[last] ?? last,
    ctrl: has("ctrl", "control") || (!isApple() && has("mod")),
    meta: has("meta", "cmd", "command") || (isApple() && has("mod")),
    alt: has("alt", "option"),
    shift: has("shift"),
  };
}

/** "mod+shift+z mod+y" is two ways to press one shortcut. */
const read = (keys: string): Combination[] => keys.trim().split(/\s+/).map(readOne);

/** Whether the press is the combination: by the character it types, or else by the place of the key. */
function matches(event: KeyboardEvent, one: Combination): "typed" | "place" | undefined {
  if (event.ctrlKey !== one.ctrl || event.metaKey !== one.meta || event.altKey !== one.alt) return undefined;
  const key = event.key.toLowerCase();
  const sameShift = event.shiftKey === one.shift;
  // `?` takes Shift on some keyboards and not on others, so for a punctuation mark the character that was typed
  // decides.
  if (key === one.key && (sameShift || (!one.shift && /^[^a-z0-9 ]$/.test(key)))) return "typed";
  // Shift types `!` on the key of 1, and a French keyboard types `&` there without it: a digit is its key. Option on
  // a Mac types another character, and a Cyrillic keyboard has no `k`: there the place of the letter decides.
  const place =
    event.code === `Digit${one.key}` ||
    (event.code === `Key${one.key.toUpperCase()}` && !/^[ -~]$/.test(key));
  return sameShift && place ? "place" : undefined;
}

/** Whether a key press is the shortcut: for an `onKeyDown` of your own. */
export const matchesShortcut = (event: KeyboardEvent, keys: string): boolean =>
  read(keys).some((one) => matches(event, one));

const APPLE_NAMES: Record<string, string> = {
  enter: "↩",
  escape: "Esc",
  backspace: "⌫",
  delete: "⌦",
  tab: "⇥",
};
const ARROWS: Record<string, string> = { arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→" };
const NAMES: Record<string, string> = { escape: "Esc", " ": "Space", arrowup: "ArrowUp" };

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

/** The keys as this platform writes them: `⇧⌘K` or `Ctrl+Shift+K`. The first way, if there are several. */
export function shortcutText(keys: string): string {
  const { key, ctrl, alt, shift, meta } = read(keys)[0];
  const name = (isApple() && APPLE_NAMES[key]) || ARROWS[key] || NAMES[key] || capital(key);
  const text = isApple()
    ? `${ctrl ? "⌃" : ""}${alt ? "⌥" : ""}${shift ? "⇧" : ""}${meta ? "⌘" : ""}${name}`
    : [ctrl && "Ctrl", alt && "Alt", shift && "Shift", meta && "Meta", name].filter(Boolean).join("+");
  // An isolate that runs left to right, so that a right-to-left page doesn't turn the keys around.
  return `\u2066${text}\u2069`;
}

/** The value of `aria-keyshortcuts`. */
export function shortcutAria(keys: string): string {
  return read(keys)
    .map(({ key, ctrl, alt, shift, meta }) => {
      const name =
        key === " "
          ? "Space"
          : key === "+"
            ? "Plus"
            : key.replace(/^(arrow)?(.)/, (_, arrow, first) => (arrow ? "Arrow" : "") + first.toUpperCase());
      return [ctrl && "Control", alt && "Alt", shift && "Shift", meta && "Meta", name]
        .filter(Boolean)
        .join("+");
    })
    .join(" ");
}

type Registered = {
  keys: string;
  handler: (event: KeyboardEvent) => void;
  options: Accessor<ShortcutOptions>;
};

/** The shortcuts of the page, the newest last. */
const registered = new Set<Registered>();

const TEXT_FIELD =
  "textarea, select, [contenteditable]:not([contenteditable=false]), input:not([type=button], [type=checkbox], [type=color], [type=file], [type=image], [type=radio], [type=range], [type=reset], [type=submit])";
/** What Space and Enter press. */
const PRESSABLE =
  "button, a[href], summary, input, [role=button], [role=menuitem], [role=option], [role=tab]";

/** When each dialog and popover was opened, as a count: the page can't be asked which one is on top. */
const openedAt = new WeakMap<EventTarget, number>();
let openings = 0;
const onToggle = (event: ToggleEvent) => {
  if (event.newState === "open") openedAt.set(event.target!, ++openings);
};

/** Whether a modal dialog, or a menu for Escape, has the keyboard. A shortcut that belongs in it still runs. */
function isCovered(event: KeyboardEvent, owner: HTMLElement | undefined): boolean {
  const top = [
    ...document.querySelectorAll<HTMLElement>(
      event.key === "Escape" ? "dialog:modal, [popover]:not([popover=manual]):popover-open" : "dialog:modal",
    ),
  ]
    .toSorted((a, b) => (openedAt.get(a) ?? 0) - (openedAt.get(b) ?? 0))
    .at(-1);
  return top !== undefined && !(owner && top.contains(owner));
}

function runs({ keys, options }: Registered, event: KeyboardEvent): boolean {
  if (!matchesShortcut(event, keys)) return false;
  const { allowInInput = "modifier", repeat = false, within, owner } = untrack(options);
  if ((event.repeat && !repeat) || owner?.checkVisibility() === false) return false;
  // The first of the path, because a field in a shadow root isn't the event's target out here.
  const target = event.composedPath()[0];
  if (within && !(target instanceof Node && within.contains(target))) return false;
  if (target instanceof Element) {
    const modified = event.ctrlKey || event.metaKey || event.altKey;
    if (target.closest(TEXT_FIELD) && !(allowInInput === "modifier" ? modified : allowInInput)) return false;
    if ((event.key === " " || event.key === "Enter") && !modified && target.closest(PRESSABLE)) return false;
  }
  return !isCovered(event, within ?? owner);
}

/** The key whose press ran a shortcut, while it is held. */
let held: string | undefined;

function onKeyDown(event: KeyboardEvent): void {
  // Autofill sends a `keydown` that is a plain Event.
  if (!(event instanceof KeyboardEvent)) return;
  if (!event.repeat) held = undefined;
  // A component that used the key has prevented its default. 229 is WebKit's Enter that confirms a composition.
  // AltGr types a character and reads as Control+Alt.
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
  if (event.getModifierState("AltGraph")) return;
  const ready = [...registered].toReversed().filter((one) => runs(one, event));
  // `-` on a French keyboard is also the place of 6.
  const typed = ready.filter(({ keys }) => read(keys).some((one) => matches(event, one) === "typed"));
  const candidates = typed.length > 0 ? typed : ready;
  const chosen = candidates.find((one) => untrack(one.options).within) ?? candidates[0];
  if (chosen) held = event.code;
  // Held a moment too long, Control+S would otherwise save the page as well.
  else if (!event.repeat || event.code !== held) return;
  event.preventDefault();
  chosen?.handler(event);
}

let listening = false;
function listen(): void {
  if (listening) return;
  listening = true;
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("toggle", onToggle, { capture: true });
}

/** Runs `handler` for `keys` while the component is in the page. Undefined keys are no shortcut. */
export function createShortcutKeys(
  keys: Accessor<string | undefined>,
  handler: (event: KeyboardEvent) => void,
  options: Accessor<ShortcutOptions>,
): void {
  createEffect(
    () => keys(),
    (current) => {
      if (!current) return;
      const entry = { keys: current, handler, options };
      listen();
      registered.add(entry);
      return () => {
        registered.delete(entry);
      };
    },
  );
}

/** The shortcuts in the page that say what they do, for a help screen. */
export const activeShortcuts = (): { keys: string; text: string; description: string }[] =>
  [...registered].flatMap(({ keys, options }) => {
    const { description } = untrack(options);
    return description ? [{ keys, text: shortcutText(keys), description }] : [];
  });
