// What the docs' pages need from the browser and the build: the route, the navigation, demo sources and the
// generated API records (both loaded on demand), the page's headings, the theme and the clipboard.
import { createSignal, onCleanup, type Accessor } from "solid-js";

const BASE = import.meta.env.BASE_URL;

/** The page's path without the site's base or slashes at its ends: "" for the home page. */
export function pagePath(): string {
  const path = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname;
  return path.replace(/^\/+|\/+$|\/index\.html$/g, "");
}

/** The URL of a page of the site, from its path ("components/popover"). */
export function href(path: string): string {
  return path === "" ? BASE : `${BASE}${path}/`;
}

export type NavItem = { title: string; path: string; href: string; current: boolean };
export type NavGroup = { title: string; items: NavItem[] };

const COMPONENTS = [
  "accordion",
  "alert-dialog",
  "autocomplete",
  "avatar",
  "button",
  "calendar",
  "carousel",
  "chart",
  "checkbox",
  "checkbox-group",
  "collapsible",
  "color-picker",
  "combobox",
  "command",
  "context-menu",
  "conversation",
  "date-field",
  "date-picker",
  "date-range-picker",
  "dialog",
  "drawer",
  "field",
  "fieldset",
  "file-upload",
  "form",
  "image-cropper",
  "input",
  "listbox",
  "menu",
  "menubar",
  "meter",
  "motion",
  "native-select",
  "navigation-menu",
  "number-field",
  "otp-field",
  "pagination",
  "password-input",
  "popover",
  "preview-card",
  "progress",
  "prompt-input",
  "question",
  "radio",
  "rating",
  "schedule",
  "scroll-area",
  "segmented-control",
  "select",
  "separator",
  "slider",
  "sortable",
  "splitter",
  "stepper",
  "switch",
  "table",
  "table-of-contents",
  "tabs",
  "tags-input",
  "textarea",
  "time-field",
  "time-picker",
  "time-range-picker",
  "timeline",
  "toast",
  "toggle",
  "toggle-group",
  "token-input",
  "toolbar",
  "tooltip",
  "trace",
  "tree",
  "trigger-menu",
  "waterfall",
];

// Words that aren't written with only their first letter capital.
const WORDS: Record<string, string> = { otp: "OTP", of: "of" };

const titled = (slug: string) =>
  slug
    .split("-")
    .map((word) => WORDS[word] ?? word[0].toUpperCase() + word.slice(1))
    .join(" ");

const GROUPS: { title: string; pages: [title: string, path: string][] }[] = [
  {
    title: "Overview",
    pages: [
      ["Quick start", "overview/quick-start"],
      ["Platform first", "overview/platform-first"],
      ["Accessibility", "overview/accessibility"],
      ["About", "overview/about"],
    ],
  },
  {
    title: "Handbook",
    pages: [
      ["Styling", "handbook/styling"],
      ["Animation", "handbook/animation"],
      ["Composition", "handbook/composition"],
      ["Primitives", "handbook/primitives"],
      ["Forms", "handbook/forms"],
      ["Working with a server", "handbook/server-data"],
      ["Keyboard shortcuts", "handbook/shortcuts"],
      ["Preferences", "handbook/preferences"],
    ],
  },
  {
    // Things that are not component families here, because the platform already supplies their behaviour: how to
    // compose them from what exists.
    title: "Recipes",
    pages: [
      ["Reports", "recipes/reports"],
      ["Steps", "recipes/steps"],
      ["Surveys", "recipes/surveys"],
    ],
  },
  { title: "Components", pages: COMPONENTS.map((slug) => [titled(slug), `components/${slug}`]) },
];

export function navigation(): NavGroup[] {
  const current = pagePath();
  return GROUPS.map((group) => ({
    title: group.title,
    items: group.pages.map(([title, path]) => ({ title, path, href: href(path), current: path === current })),
  }));
}

/** The pages before and after this one in the navigation's order. */
export function neighbours(): { previous: NavItem | undefined; next: NavItem | undefined } {
  const all = navigation().flatMap((group) => group.items);
  const index = all.findIndex((item) => item.current);
  return { previous: index > 0 ? all[index - 1] : undefined, next: index >= 0 ? all[index + 1] : all[0] };
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A sentence from the source as HTML: escaped, with `backticked` words as inline code. */
export function prose(text: string): string {
  return escape(text).replace(/`([^`]+)`/g, '<code translate="no">$1</code>');
}

// The files under docs/demos, each as the HTML the build highlighted it to (vite.docs.config.ts).
const highlightedSources = import.meta.glob<string>("../../demos/**/*.{rx,css,txt}", {
  query: "?highlighted",
  import: "default",
});

/** A value that is `initial` until `load` resolves. */
function lazy<T>(initial: T, load: (() => Promise<T>) | undefined): Accessor<T> {
  // Boxed: a signal given a function takes it for a computation.
  const [box, setBox] = createSignal({ value: initial });
  let live = true;
  onCleanup(() => {
    live = false;
  });
  void load?.().then((value) => {
    if (live) setBox({ value });
  });
  return () => box().value;
}

/** A file under docs/demos ("popover/hero.rx") highlighted as HTML, "" until it has loaded. */
export function highlightedSourceOf(path: string): Accessor<string> {
  return lazy("", highlightedSources[`../../demos/${path}`]);
}

/**
 * Puts the text of highlighted HTML on the clipboard: a demo's source as the page shows it. Nothing is awaited
 * before the write, which Safari only allows while the click that asked for it is being handled.
 */
export async function copyCode(html: string): Promise<void> {
  const holder = document.createElement("template");
  holder.innerHTML = html;
  await navigator.clipboard.writeText(holder.content.textContent);
}

/**
 * Text written in a page, highlighted as HTML. The highlighter is fetched for it, so the text shows plain until
 * that arrives; a file under docs/demos is highlighted by the build instead (`highlightedSourceOf`).
 */
export function highlightedCode(code: string, lang: string): Accessor<string> {
  return lazy(escape(code), () => import("./highlight.ts").then(({ highlight }) => highlight(code, lang)));
}

type Api = { family: string; parts: unknown[] };
const apis = import.meta.glob<Api>("../../generated/api/*.json", { import: "default" });

/** A family's generated API record (scripts/gen-api.mjs); no parts until it has loaded. */
export function apiOf(family: string): Accessor<Api> {
  return lazy({ family, parts: [] }, apis[`../../generated/api/${family}.json`]);
}

export type Heading = { id: string; text: string; level: number };

const sameHeadings = (a: Heading[], b: Heading[]) =>
  a.length === b.length && a.every((heading, index) => heading.id === b[index].id);

/** The page's section headings (`h2[id]`, `h3[id]` inside the article), kept current as content arrives. */
export function headings(): Accessor<Heading[]> {
  const [found, setFound] = createSignal<Heading[]>([]);
  const scan = () => {
    // A demo's own headings (a popover's title) are not sections of the page.
    const sections = [...document.querySelectorAll<HTMLElement>("article h2[id], article h3[id]")].filter(
      (heading) => !heading.closest(".demo"),
    );
    // An entry that is still there keeps its object, so the list that renders them keeps its rows.
    const known = new Map(found().map((entry) => [entry.id, entry]));
    const next = sections.map((heading) => {
      const text = heading.textContent ?? "";
      const before = known.get(heading.id);
      return before && before.text === text
        ? before
        : { id: heading.id, text, level: heading.tagName === "H2" ? 2 : 3 };
    });
    if (!sameHeadings(found(), next)) setFound(next);
  };
  const observer = new MutationObserver(scan);
  queueMicrotask(() => {
    scan();
    observer.observe(document.body, { childList: true, subtree: true });
    // A link to a section of a page whose content arrived after the browser tried to scroll to it.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
  onCleanup(() => observer.disconnect());
  return found;
}

export function setTitle(title: string): void {
  document.title = `${title} · Bisque`;
}

export function toggleTheme(): void {
  const rootElement = document.documentElement;
  const dark = rootElement.dataset.theme
    ? rootElement.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  rootElement.dataset.theme = dark ? "light" : "dark";
  syncThemeColor();
  try {
    localStorage.setItem("bisque-theme", rootElement.dataset.theme);
  } catch {
    // Storage can be unavailable (private mode); the theme then lasts for this page.
  }
}

export function syncThemeColor(): void {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
}
