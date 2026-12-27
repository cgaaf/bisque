import { expect, test } from "vitest";
import { findTrigger, type FoundTrigger, type Trigger } from "./trigger-match.ts";

const found = (text: string, ...triggers: Trigger[]) => {
  const match = findTrigger(text, triggers);
  return match && `${match.char}|${match.query}`;
};

test("a trigger at the start of a word, with what is typed after it", () => {
  const at = { char: "@" };
  expect(found("@", at)).toBe("@|");
  expect(found("Hi @ad", at)).toBe("@|ad");
  expect(found("(@ad", at)).toBe("@|ad");
  expect(found("ada@example", at)).toBeUndefined();
  expect(found("@ada and", at)).toBeUndefined();
  expect(found("@ada\nlo", { char: "@", spaces: true })).toBeUndefined();
  expect(found("@Ada Lo", { char: "@", spaces: true })).toBe("@|Ada Lo");
  expect(found("a @ b", { char: "@", spaces: true })).toBeUndefined();
});

test("where a trigger may be, and which of several wins", () => {
  const slash = { char: "/", boundary: "start" as const };
  expect(found("/st", slash)).toBe("/|st");
  expect(found(" /st", slash)).toBeUndefined();
  expect(found("/st /a", slash)).toBeUndefined();
  expect(found("a:sm", { char: ":", boundary: "any" })).toBe(":|sm");
  expect(found("@a #b", { char: "@", spaces: true }, { char: "#" })).toBe("#|b");
  expect(found("[[no", { char: "[", boundary: "any" }, { char: "[[" })).toBe("[[|no");
  expect(found("@abcd", { char: "@", maxLength: 3 })).toBeUndefined();
});

/** Every place there is, tried one by one. */
function slowly(text: string, triggers: Trigger[]): FoundTrigger | undefined {
  const all = triggers.flatMap(({ char, boundary = "word", spaces = false, maxLength = 50 }) =>
    Array.from({ length: text.length }, (_, start) => ({
      char,
      query: text.slice(start + char.length),
      start,
    }))
      .filter(({ start }) => text.startsWith(char, start))
      .filter(({ start }) =>
        boundary === "any"
          ? true
          : start === 0 || (boundary === "word" && " \n([\uFFFC".includes(text[start - 1])),
      )
      .filter(
        ({ query }) =>
          query.length <= maxLength &&
          !/[\n\uFFFC]/.test(query) &&
          (spaces ? !query.startsWith(" ") : !query.includes(" ")),
      ),
  );
  return all.toSorted((a, b) => a.query.length - b.query.length || b.char.length - a.char.length)[0];
}

test("for any text it finds what trying every place finds", () => {
  let state = 11;
  const next = (below: number) => (state = (state * 1103515245 + 12345) % 2147483648) % below;
  const letters = ["@", "@", "#", "[", "a", " ", "\n", "(", "\uFFFC"];
  const boundaries = ["word", "start", "any", undefined] as const;
  let matches = 0;
  for (let run = 0; run < 20000; run++) {
    const text = Array.from({ length: next(9) }, () => letters[next(letters.length)]).join("");
    const triggers = ["@", "#", "[", "[["]
      .filter(() => next(2) === 0)
      .map((char) => ({ char, boundary: boundaries[next(4)], spaces: next(2) === 0, maxLength: next(5) }));
    const match = findTrigger(text, triggers);
    expect({ text, triggers, match }).toEqual({ text, triggers, match: slowly(text, triggers) });
    if (match) matches++;
  }
  expect(matches).toBeGreaterThan(2000);
});
