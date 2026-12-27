// Writes the SolidJS version of every `.rx` module: `src/x/y.rx` becomes `solid/x/y.tsx`, with `y.module.css` beside it
// if it has styles. The output is generated: change the `.rx`.
//   node scripts/solid/generate.ts src solid [file.rx …]
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { convert, Unsupported } from "./convert.ts";
import { loadModules } from "./rx/modules.ts";
const [root, out, ...given] = process.argv.slice(2).map((p) => path.resolve(p));
const files = given.length
  ? given
  : globSync("**/*.rx", { cwd: root })
      .filter((file) => !file.endsWith(".d.rx"))
      .map((file) => path.join(root, file));
const read = (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : undefined);
/** `.rx` reaches TypeScript through a `.js` that re-exports it. TSX imports the TypeScript, for its real types: from the
 *  one file, or from a module written here when there are several. */
const direct = (p: string) => {
  const lines = p.endsWith(".js")
    ? (read(p) ?? "").split("\n").filter((l) => l.trim() && !l.startsWith("//"))
    : [];
  const files = lines.map((l) => /^export \* from "(.+\.ts)";$/.exec(l)?.[1]);
  if (!files.length || files.includes(undefined)) return p;
  const found = files.map((f) => path.resolve(path.dirname(p), f!));
  if (found.length === 1) return found[0];
  const target = path.join(out, path.relative(root, p).replace(/\.js$/, ".ts"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(
    target,
    found.map((f) => `export * from ${JSON.stringify(path.relative(path.dirname(target), f))};\n`).join(""),
  );
  return target;
};
let bad = 0;
for (const file of files) {
  try {
    const target = path.join(out, path.relative(root, file).replace(/\.rx$/, ".tsx"));
    const dir = path.dirname(target);
    const rel = (p: string) => {
      const r = path.relative(dir, p);
      return r.startsWith(".") ? r : `./${r}`;
    };
    const fixture = /\/(fixtures|examples|bench)\//.test(file);
    const r = convert(loadModules(file, read), file, read(file)!, {
      helper: rel(path.join(out, fixture ? "testing.ts" : "watch.ts")),
      fixture,
      show: fixture,
      rewrite: (from) =>
        from.startsWith(".") && !from.endsWith(".tsx")
          ? rel(direct(path.resolve(path.dirname(file), from)))
          : from,
    });
    mkdirSync(dir, { recursive: true });
    writeFileSync(target, r.code);
    if (r.css) writeFileSync(path.join(dir, r.cssName!), r.css);
  } catch (e) {
    bad++;
    console.log(`${path.relative(root, file)}: ${e instanceof Unsupported ? e.message : (e as Error).stack}`);
  }
}
console.log(`${files.length - bad} of ${files.length}`);
