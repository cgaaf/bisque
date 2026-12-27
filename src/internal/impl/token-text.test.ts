import { expect, test } from "vitest";
import { formatTokens, parseTokens, type Token } from "./token-text.ts";

const ada: Token = { type: "mention", value: "ada", label: "Ada Lovelace" };

test("tokens are written into the text and read back", () => {
  expect(formatTokens(["Ask ", ada, "?"])).toBe("Ask [@Ada Lovelace](mention:ada)?");
  expect(parseTokens("Ask [@Ada Lovelace](mention:ada)?")).toEqual(["Ask ", ada, "?"]);
  expect(parseTokens("")).toEqual([]);
  expect(parseTokens(formatTokens([{ type: "file", value: "a(1).ts", label: "a [1]" }]))).toEqual([
    { type: "file", value: "a(1).ts", label: "a [1]" },
  ]);
});

test("ordinary text stays as it is written", () => {
  for (const text of ["list[0]", "[x](https://example.com)", String.raw`C:\dir`, "a@b.c", "- [ ] todo"])
    expect(formatTokens([text])).toBe(text);
  expect(parseTokens(formatTokens(["[@a](b:c)"]))).toEqual(["[@a](b:c)"]);
});

test("for any content, what is written reads back the same", () => {
  let state = 5;
  const next = (below: number) => (state = (state * 1103515245 + 12345) % 2147483648) % below;
  const letters = ["[", "]", "(", ")", "@", "\\", ":", "a", "b", " ", "\n", "[@a](b:c)"];
  const text = (length: number) => Array.from({ length }, () => letters[next(letters.length)]).join("");
  for (let run = 0; run < 20000; run++) {
    const content: (string | Token)[] = [];
    for (let left = next(5); left > 0; left--) {
      const plain = text(1 + next(6));
      if (next(2) === 0 && typeof content.at(-1) !== "string") content.push(plain);
      else content.push({ type: ["a", "b-c", "d_1"][next(3)], value: text(next(5)), label: text(next(5)) });
    }
    const written = formatTokens(content);
    expect({ written, read: parseTokens(written) }).toEqual({ written, read: content });
  }
});

test("any text at all is read, and writing what was read reads the same again", () => {
  let state = 9;
  const next = (below: number) => (state = (state * 1103515245 + 12345) % 2147483648) % below;
  const letters = ["[@", "](", "]", ")", "\\", "a:", "a", " "];
  for (let run = 0; run < 20000; run++) {
    const text = Array.from({ length: next(10) }, () => letters[next(letters.length)]).join("");
    const content = parseTokens(text);
    expect({ text, read: parseTokens(formatTokens(content)) }).toEqual({ text, read: content });
  }
});
