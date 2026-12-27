import { expect, test } from "vitest";
import { foldText, matchText, type TextFilter } from "./text-match.ts";

/** The same labels and queries on every run. */
function randomTexts(seed: number) {
  let state = seed;
  const next = (below: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state % below;
  };
  const letters = ["a", "b", "é", "e\u0301", "A", " ", "-", "ß", "İ", "ﬁ", "o"];
  const text = (length: number) => Array.from({ length }, () => letters[next(letters.length)]).join("");
  return { next, text };
}

const matched = (label: string, query: string, filter: TextFilter) => {
  const match = matchText(foldText(label), query, filter);
  return match && match.ranges.map(([start, end]) => label.slice(start, end));
};

test("a part of the label that is together is marked, a word start first", () => {
  expect(matched("Open Profile", "prof", "fuzzy")).toEqual(["Prof"]);
  expect(matched("Capo podium", "po", "contains")).toEqual(["po"]);
  expect(matchText(foldText("Capo podium"), "po", "contains")!.ranges).toEqual([[5, 7]]);
  expect(matched("Inès Moreau", "ines", "contains")).toEqual(["Inès"]);
  expect(matched("New file", "file", "startsWith")).toBeUndefined();
  expect(matched("  New file", "new", "startsWith")).toEqual(["New"]);
});

test("fuzzy finds letters in order, preferring word starts", () => {
  expect(matched("Open new file", "nf", "fuzzy")).toEqual(["n", "f"]);
  expect(matchText(foldText("Open new file"), "nf", "fuzzy")!.ranges).toEqual([
    [5, 6],
    [9, 10],
  ]);
  expect(matched("New file", "nf", "contains")).toBeUndefined();
  expect(matched("New file", "fn", "fuzzy")).toBeUndefined();
});

test("better matches score higher", () => {
  const labels = ["Settings", "Open settings", "Reset", "Save extra template", "Is neat", "Other"];
  const scores = labels.map((label) => matchText(foldText(label), "set", "fuzzy")?.score ?? 0);
  expect(scores).toEqual(scores.toSorted((a, b) => b - a));
  expect(new Set(scores).size).toBe(labels.length);
});

test("a filter of your own, and none", () => {
  expect(matchText(foldText(" Ada "), "x", (label) => (label === "Ada" ? 0.5 : 0))).toEqual({
    score: 0.5,
    ranges: [],
  });
  expect(matchText(foldText("Ada"), "x", () => false)).toBeUndefined();
  expect(matchText(foldText("Ada"), "x", false)).toEqual({ score: 0, ranges: [] });
});

test("for any label: fuzzy finds every pick of its letters, and marks exactly the letters asked for", () => {
  const { next, text } = randomTexts(7);
  for (let run = 0; run < 3000; run++) {
    const label = text(1 + next(10));
    const { folded } = foldText(label);
    const query = Array.from(folded)
      .filter(() => next(3) === 0)
      .join("")
      .trim();
    if (query === "") continue;
    const match = matchText(foldText(label), query, "fuzzy");
    expect(match, `${query} in ${label}`).toBeDefined();
    const ranges = match!.ranges;
    // In order, apart, and inside the label.
    for (const [index, [start, end]] of ranges.entries()) {
      expect(start).toBeGreaterThanOrEqual(index === 0 ? 0 : ranges[index - 1][1]);
      expect(end).toBeGreaterThan(start);
      expect(end).toBeLessThanOrEqual(label.length);
    }
    const marked = foldText(ranges.map(([start, end]) => label.slice(start, end)).join("")).folded;
    const inOrder = new RegExp(Array.from(query, (letter) => RegExp.escape(letter)).join(".*"), "su");
    expect(marked, `${query} in ${label}`).toMatch(inOrder);
  }
});

test("for any label: what `contains` finds, fuzzy finds with the same score", () => {
  const { next, text } = randomTexts(11);
  for (let run = 0; run < 3000; run++) {
    const label = foldText(text(1 + next(10)));
    const query = text(1 + next(3));
    const contains = matchText(label, query, "contains");
    const plain = foldText(query.trim()).folded;
    expect(contains !== undefined, `${query} in ${label.text}`).toBe(label.folded.includes(plain));
    const fuzzy = matchText(label, query, "fuzzy");
    expect(contains ? fuzzy : undefined).toEqual(contains);
  }
});
