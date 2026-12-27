// The text of a token input: what people wrote, with each token as `[@Ada Lovelace](mention:ada)`. It is what the
// component's value is, what a form sends and what is copied, so a token survives all three.

/** A piece of the text that is moved and deleted as one. */
export type Token = {
  /** What kind it is, such as `mention` or `file`: letters, digits, `_` and `-`. */
  type: string;
  /** What it stands for in the app. */
  value: string;
  /** What people read. */
  label: string;
};

const TOKEN = String.raw`\[@((?:[^\\\]]|\\[^])*)\]\(([\w-]+):((?:[^\\)]|\\[^])*)\)`;
/** A backslash that takes the meaning of what follows away, or a token. */
const PIECES = new RegExp(String.raw`\\([\\[])|${TOKEN}`, "g");

const escaped = (text: string, end: string) => text.replaceAll("\\", "\\\\").replaceAll(end, `\\${end}`);
const unescaped = (text: string) => text.replaceAll(/\\([^])/g, "$1");

export const formatToken = ({ type, value, label }: Token): string =>
  `[@${escaped(label, "]")}](${type}:${escaped(value, ")")})`;

/** Text is written as it is, except where it would be read as a token, or as the backslash before one. */
const formatPlain = (text: string): string => text.replaceAll(/\[(?=@)|\\(?=[\\[]|$)/g, String.raw`\$&`);

export const formatTokens = (content: readonly (string | Token)[]): string =>
  content.map((piece) => (typeof piece === "string" ? formatPlain(piece) : formatToken(piece))).join("");

/** The plain pieces and the tokens of a text, in order. There are no empty pieces, and no two plain ones in a row. */
export function parseTokens(text: string): (string | Token)[] {
  const content: (string | Token)[] = [];
  let plain = "";
  let at = 0;
  for (const match of text.matchAll(PIECES)) {
    plain += text.slice(at, match.index);
    at = match.index + match[0].length;
    if (match[1] !== undefined) {
      plain += match[1];
      continue;
    }
    if (plain !== "") content.push(plain);
    plain = "";
    content.push({ type: match[3], value: unescaped(match[4]), label: unescaped(match[2]) });
  }
  plain += text.slice(at);
  if (plain !== "") content.push(plain);
  return content;
}
