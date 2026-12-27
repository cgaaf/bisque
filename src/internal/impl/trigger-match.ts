// Finding what is typed after a trigger such as `@`.

export type Trigger = {
  /** What opens the menu: `@`, `/`, `#`, or more than one character, such as `[[`. */
  char: string;
  /**
   * Where it may be: `word` is at the start of a word, `start` only at the start of the text, `any` anywhere.
   * Default: `word`.
   */
  boundary?: "word" | "start" | "any";
  /** Whether what is searched may have spaces, for full names. Default: false. */
  spaces?: boolean;
  /** The most characters searched for, after which it is text again. Default: 50. */
  maxLength?: number;
};

/** `start` is where the trigger is in the text. */
export type FoundTrigger = { char: string; query: string; start: number };

const WORD_START = /[\s([{"'“‘\uFFFC]/;

/** The trigger that `text` ends in, with what is typed after it: the one nearest to the end. */
export function findTrigger(text: string, triggers: readonly Trigger[]): FoundTrigger | undefined {
  let found: FoundTrigger | undefined;
  for (const { char, boundary = "word", spaces = false, maxLength = 50 } of triggers) {
    // A line break or a token always ends it.
    const ends = spaces ? /[\n\uFFFC]/ : /[\s\uFFFC]/;
    for (
      let start = text.lastIndexOf(char);
      start >= 0 && start >= text.length - char.length - maxLength;
      start = start === 0 ? -1 : text.lastIndexOf(char, start - 1)
    ) {
      const query = text.slice(start + char.length);
      if (ends.test(query)) break;
      const allowed =
        start === 0 || boundary === "any" || (boundary === "word" && WORD_START.test(text[start - 1]));
      if (!allowed || /^\s/.test(query)) continue;
      // Of `[` and `[[`, both ending where the query starts, the longer.
      const nearer = found ? found.query.length - query.length : 1;
      if (nearer > 0 || (nearer === 0 && char.length > found!.char.length)) found = { char, query, start };
      break;
    }
  }
  return found;
}
