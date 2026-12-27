import * as fc from "fast-check";
import { expect, test } from "vitest";
import { matchParts, searchItems } from "./search.ts";

const items = [
  { key: "1", label: "Bell", keywords: ["notification"] },
  { key: "2", label: "Lightbulb", keywords: ["idea"] },
  { key: "3", label: "Tidal wave" },
  { key: "4", label: "Idea box" },
];
const keys = (query: string, filter: Parameters<typeof searchItems>[2] = "fuzzy") =>
  searchItems(items, query, filter)
    .map((item) => item.key)
    .join("");

test("a match in the label comes before the same one in a keyword, and both before scattered letters", () => {
  expect(keys("idea")).toBe("42");
  expect(keys("ide")).toBe("423");
  expect(keys("tdw")).toBe("3");
  expect(keys("tdw", "contains")).toBe("");
  expect(keys("i", "startsWith")).toBe("42");
  // By length, "notification" being the longest of them.
  expect(keys("x", (label) => label.length)).toBe("1324");
});

// Few letters, so that queries match; an accent, a ligature and an emoji, some of which fold to another length.
const letters = (maxLength: number) =>
  fc
    .array(fc.constantFrom("a", "b", "B", "é", "e\u0301", "ß", "İ", " ", "-", "😀"), { maxLength })
    .map((all) => all.join(""));
const text = letters(12);
const sought = letters(3);
const filter = fc.constantFrom("fuzzy" as const, "contains" as const, "startsWith" as const, false as const);

test("a search takes nothing apart and adds nothing: it gives some of the same items, the order kept for equals", async () => {
  await fc.assert(
    fc.property(fc.array(text), sought, filter, (labels, query, how) => {
      const list = labels.map((label, index) => ({ key: `${index}`, label }));
      const found = searchItems(list, query, how);
      expect(new Set(found).size).toBe(found.length);
      expect(found.every((item) => list.includes(item))).toBe(true);
      const isAll = found.length === list.length && found.every((item, at) => item === list[at]);
      expect(isAll || (query.trim() !== "" && how !== false)).toBe(true);
      // Two items with one label are as good as each other.
      const outOfOrder = found.filter((item, at) =>
        found
          .slice(at + 1)
          .some((later) => later.label === item.label && Number(later.key) < Number(item.key)),
      );
      expect(outOfOrder).toEqual([]);
      // Everything that contains the text is found by the wider search too.
      const wider = searchItems(list, query, "fuzzy");
      expect(searchItems(list, query, "contains").every((item) => wider.includes(item))).toBe(true);
    }),
  );
});

test("the parts of a text make up the text, matched and unmatched in turn", async () => {
  await fc.assert(
    fc.property(text, sought, filter, (label, query, how) => {
      const parts = matchParts(label, query, how);
      expect(parts.map((part) => part.text).join("")).toBe(label);
      expect(parts.every((part) => part.text !== "")).toBe(true);
      expect(parts.every((part, at) => at === 0 || part.matched !== parts[at - 1].matched)).toBe(true);
      const isFound = searchItems([{ key: "1", label }], query, how).length > 0;
      expect(isFound || !parts.some((part) => part.matched)).toBe(true);
    }),
  );
});
