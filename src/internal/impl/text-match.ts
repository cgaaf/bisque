// Matching a search text with a label, ignoring case and accents, and saying which characters matched.

/** Which part of the label matched, as offsets into it: [start, end). */
export type TextRange = [number, number];
export type TextMatch = { score: number; ranges: TextRange[] };

/**
 * `fuzzy`: the letters in order, not necessarily together. A function returns whether it matches, or a score where 0
 * is no match. `false`: everything matches, for options a server has filtered.
 */
export type TextFilter =
  | "fuzzy"
  | "contains"
  | "startsWith"
  | false
  | ((label: string, query: string) => boolean | number);

/** A label folded to lower case without accents, and where each folded character is in the label. */
export type FoldedText = { text: string; folded: string; starts: number[]; ends: number[] };

export function foldText(text: string): FoldedText {
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let at = 0;
  for (const character of text) {
    const end = at + character.length;
    const plain = character.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\p{M}/gu, "");
    // An accent that follows its letter as a character of its own belongs to that letter.
    if (plain === "" && ends.length > 0) ends[ends.length - 1] = end;
    for (let index = 0; index < plain.length; index++) {
      starts.push(at);
      ends.push(end);
    }
    folded += plain;
    at = end;
  }
  return { text, folded, starts, ends };
}

const isWordStart = (folded: string, at: number): boolean =>
  at === 0 || !/[\p{L}\p{N}]/u.test(folded[at - 1]);

/** Where `wanted` is in `folded`: the first time a word starts with it, if one does, else the first time. */
function placeOf(folded: string, wanted: string): number {
  const first = folded.indexOf(wanted);
  for (let at = first; at !== -1; at = folded.indexOf(wanted, at + 1)) if (isWordStart(folded, at)) return at;
  return first;
}

/** Where the characters of `query` are in `folded`, in order, taking the start of a word where it can. */
function lettersOf(folded: string, query: string): number[] | undefined {
  // The last place each character can have for the ones after it to fit: a word start beyond it is not taken.
  const latest: number[] = [];
  for (let index = query.length - 1, before = folded.length; index >= 0; index--) {
    before = before === 0 ? -1 : folded.lastIndexOf(query[index], before - 1);
    if (before === -1) return undefined;
    latest[index] = before;
  }
  const places: number[] = [];
  for (let index = 0, from = 0; index < query.length; index++) {
    let place = folded.indexOf(query[index], from);
    // Beside the one before is best, then a word start, then anywhere.
    if (!(index > 0 && place === from)) {
      for (
        let next = place;
        next !== -1 && next <= latest[index];
        next = folded.indexOf(query[index], next + 1)
      ) {
        if (isWordStart(folded, next)) {
          place = next;
          break;
        }
      }
    }
    places.push(place);
    from = place + 1;
  }
  return places;
}

function rangesOf({ starts, ends }: FoldedText, places: number[]): TextRange[] {
  const ranges: TextRange[] = [];
  for (const place of places) {
    const last = ranges.at(-1);
    if (last && starts[place] <= last[1]) last[1] = Math.max(last[1], ends[place]);
    else ranges.push([starts[place], ends[place]]);
  }
  return ranges;
}

/** Undefined when the label doesn't match. The higher the score the better: whole text over scattered letters. */
export function matchText(label: FoldedText, query: string, filter: TextFilter): TextMatch | undefined {
  const trimmed = query.trim();
  if (trimmed === "" || filter === false) return { score: 0, ranges: [] };
  if (typeof filter === "function") {
    const score = Number(filter(label.text.trim(), trimmed));
    return score > 0 ? { score, ranges: [] } : undefined;
  }
  const wanted = foldText(trimmed).folded;
  const { folded } = label;
  const begin = folded.length - folded.trimStart().length;
  const at =
    filter === "startsWith" ? (folded.startsWith(wanted, begin) ? begin : -1) : placeOf(folded, wanted);
  if (at !== -1) {
    const score = at === begin ? 4 : isWordStart(folded, at) ? 3 : 2;
    return {
      score,
      ranges: rangesOf(
        label,
        Array.from(wanted, (_, index) => at + index),
      ),
    };
  }
  const places = filter === "fuzzy" ? lettersOf(folded, wanted) : undefined;
  if (!places) return undefined;
  const close = places.filter(
    (place, index) => isWordStart(folded, place) || place === places[index - 1] + 1,
  );
  return { score: 1 + (0.9 * close.length) / places.length, ranges: rangesOf(label, places) };
}

/** `matchText` for something that also has keywords: one counts for less than the same match in the label. */
export function matchLabel(
  label: FoldedText,
  keywords: FoldedText[],
  query: string,
  filter: TextFilter,
): TextMatch | undefined {
  const match = matchText(label, query, filter);
  const others = keywords.map((keyword) => (matchText(keyword, query, filter)?.score ?? -1) * 0.9);
  const score = Math.max(match?.score ?? -1, ...others);
  return score < 0 ? undefined : { score, ranges: match?.ranges ?? [] };
}
