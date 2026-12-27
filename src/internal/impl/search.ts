// Searching a list held as data, for a widget of an app's own. Command and the menus search the page: ./option-list.ts.
import type { ListItem } from "./list-data.ts";
import { foldText, matchLabel, matchText, type TextFilter } from "./text-match.ts";

/** A piece of a text, and whether it is what was searched for. */
export type MatchPart = { text: string; matched: boolean };

/**
 * The items that match `query`, best first, and in the list's order where two match as well. The items are the same
 * objects, and an empty query gives all of them.
 */
export function searchItems<T extends ListItem & { keywords?: string[] }>(
  items: T[],
  query: string,
  filter: TextFilter,
): T[] {
  if (query.trim() === "") return items;
  return items
    .flatMap((item) => {
      const match = matchLabel(
        foldText(item.label ?? ""),
        (item.keywords ?? []).map(foldText),
        query,
        filter,
      );
      return match ? [{ item, score: match.score }] : [];
    })
    .toSorted((a, b) => b.score - a.score)
    .map(({ item }) => item);
}

/** `text` in pieces, to put what matches `query` in a `<mark>`. */
export function matchParts(text: string, query: string, filter: TextFilter): MatchPart[] {
  const parts: MatchPart[] = [];
  const add = (from: number, to: number, matched: boolean) => {
    if (to > from) parts.push({ text: text.slice(from, to), matched });
  };
  let at = 0;
  for (const [start, end] of matchText(foldText(text), query, filter)?.ranges ?? []) {
    add(at, start, false);
    add(start, end, true);
    at = end;
  }
  add(at, text.length, false);
  return parts;
}
