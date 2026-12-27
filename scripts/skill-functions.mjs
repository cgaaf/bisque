// What the agent skill says of the functions an app calls: those of src/functions.js and of src/primitives/, with
// their comments, their signatures and the types they name, copied from the source.
import { globSync, readFileSync } from "node:fs";
import { basename } from "node:path";

const src = new URL("../src/", import.meta.url).pathname;
const read = (file) => readFileSync(src + file, "utf8");

/** A class as its public members: what `row.` and `column.` offer, without the code. */
function members(source) {
  const lines = [];
  let comment = [];
  let skipping = false;
  for (const line of source.split("\n").slice(1)) {
    if (skipping) skipping = !/^ {2}\}/.test(line);
    else if (/^ {2}(\/\*\*| \*)/.test(line)) comment.push(line);
    else if (/^ {2}\S/.test(line) && line !== "  }") {
      const block = line.endsWith("{");
      if (!/^ {2}(#|constructor|get #|\/\/|private )/.test(line)) {
        const signature = line
          .replace(/ \{$/, "")
          .replace(/^( {2})get (\w+)\(\)/, "$1readonly $2")
          .replace(/(\w+) = (?:false|!untrack\(\(\) => this\.\w+\))/g, "$1?: boolean");
        if (!comment.join().includes("not for apps")) lines.push(...comment, signature.replace(/;?$/, ";"));
      }
      comment = [];
      skipping = block;
    }
  }
  return lines;
}

// Every type and class of src/internal/impl, as source with its comment.
const types = new Map();
for (const file of globSync("internal/impl/*.ts", { cwd: src }).toSorted()) {
  if (file.endsWith(".test.ts")) continue;
  for (const [, comment = "", kind, name, body] of read(file).matchAll(
    /^(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n)?(?:export )?(type|interface|class) (\w+)([^\n]*(?:\n(?: [^\n]*|(?=\n)))*(?:\n\};?)?)/gm,
  )) {
    const text =
      kind === "class"
        ? `type ${name} = {\n${members(body).join("\n")}\n};`
        : `${kind} ${name}${body}`.replace(/\n *\/\*\* [^\n]*not for apps[^\n]*\n[^\n]*/g, "");
    if (name === "Any") continue;
    const lines = text.trimEnd().split("\n");
    types.set(
      `${basename(file)}#${name}`,
      comment +
        lines
          .filter((line) => !/oxlint/.test(line))
          .map((line) => (/^\s*[/*]/.test(line) ? line : line.replace(/\bAny\b/g, "any")))
          .join("\n"),
    );
  }
}

/** The types a text names, and those they name. `import("…/table.ts").Table` says which file; else `file` is it. */
function named(text, file, found = new Map()) {
  for (const [, from, name] of text.matchAll(/(?:import\("[^"]*?([\w-]+\.ts)"\)\.)?\b([A-Z]\w+)/g)) {
    const own = `${from ?? file}#${name}`;
    const key = types.has(own) ? own : [...types.keys()].find((other) => other.endsWith(`#${name}`));
    if (!key || found.has(key)) continue;
    found.set(key, types.get(key));
    named(types.get(key).replace(/\/\*\*[\s\S]*?\*\//g, ""), key.split("#")[0], found);
  }
  return found;
}

const signature = (line) =>
  line
    .replace(/^export (pure )?fn /, "")
    .replace(/ instantiates$/, "")
    .replace(/import\("[^"]*"\)\./g, "")
    .replace(/\bref /g, "");

const declarations = read("functions.d.rx").split("\n");
/** `{ name, module, comment, line, types }` for each function of functions.js. */
export const functions = [
  ...read("functions.js").matchAll(
    /((?:^\/\/[^\n]*\n)+)export \{ (\w+) \} from "\.\/internal\/([\w-]+)\.js";/gm,
  ),
].map(([, comment, name, module]) => {
  const line = declarations.find((text) => new RegExp(`\\bfn ${name}\\(`).test(text));
  // A type of the declarations' own, such as `SearchFilter`, stands for one in the source.
  const aliases = declarations.filter((text) => {
    const alias = /^export type (\w+) = import/.exec(text)?.[1];
    return alias && new RegExp(`\\b${alias}\\b`).test(line);
  });
  return { name, module, comment, line, types: named([line, ...aliases].join("\n")), aliases };
});

/** Functions as a code block: comments, signatures, then the types. */
export function functionBlock(list) {
  const shown = new Map(list.flatMap((fn) => [...fn.types]));
  const renamed = list
    .flatMap((fn) => fn.aliases)
    .map((text) => /^export type (\w+) = import\("[^"]*"\)\.(\w+)/.exec(text))
    .filter((match) => match && match[1] !== match[2])
    .map(([, alias, name]) => `type ${alias} = ${name}`);
  return [
    "```ts",
    list.map((fn) => `${fn.comment}${signature(fn.line)}`).join("\n\n"),
    ...(shown.size ? ["", [...new Set(renamed), ...shown.values()].join("\n\n")] : []),
    "```",
  ].join("\n");
}

/** Each file of src/primitives as its comments, types and signatures. */
export const primitives = globSync("primitives/*.rx", { cwd: src })
  .toSorted()
  .map((file) => {
    const source = read(file);
    const intro = /^(?:\/\/[^\n]*\n)+/.exec(source)?.[0] ?? "";
    const exported = [
      ...source.matchAll(
        /^((?:\/\/[^\n]*\n)*)export (?:(type \w+ = \{\n[\s\S]*?\n\}|type [^\n]*)|(fn [^\n]*?)(?: \{| => .*)$)/gm,
      ),
    ].map(([, comment, type, fn]) => comment + (type ?? signature(`export ${fn}`)));
    return {
      file,
      intro: intro.replace(/^\/\/ ?/gm, "").trim(),
      block: ["```ts", exported.join("\n\n"), "```"].join("\n"),
    };
  });
