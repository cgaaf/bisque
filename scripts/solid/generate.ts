// Writes the SolidJS version of a folder of `.rx`: `src/x/y.rx` becomes `solid/x/y.tsx`, with `y.module.css` beside it
// if it has styles, and `solid/types` has the declarations an app's type checker reads. All of it is generated: change
// the `.rx`.
//   node scripts/solid/generate.ts [from=src] [to=solid] [options]
//     --check                  fails when what was there wasn't up to date (and leaves it up to date)
//     --fixtures               only the pages the tests mount, which are neither type-checked nor committed
//     --package <folder>=<name>   a folder of `.rx` that a package has the SolidJS version of
//     --solid <folder>         where to find the Solid to check the types against
import { execFileSync } from "node:child_process";
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { convert, Unsupported } from "./convert.ts";
import { loadModules } from "./rx/modules.ts";
import { settleTypes } from "./types.ts";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    check: { type: "boolean" },
    fixtures: { type: "boolean" },
    package: { type: "string" },
    solid: { type: "string", default: "." },
  },
});
const [root, out] = [positionals[0] ?? "src", positionals[1] ?? "solid"].map((folder) =>
  path.resolve(folder),
);
const [packaged, packageName] = flags.package?.split("=") ?? [];
const FIXTURE = /[\\/]fixtures[\\/]/;

const read = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : undefined);
const written = new Set<string>();
const write = (file: string, text: string) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  written.add(file);
};
const from = (file: string, target: string) => {
  const relative = path.relative(path.dirname(file), target);
  return relative.startsWith(".") ? relative : `./${relative}`;
};
const output = (file: string, extension: string) =>
  path.join(out, path.relative(root, file)).replace(/\.\w+$/, extension);

/**
 * `.rx` reaches TypeScript through a `.js` that re-exports it. TSX imports the TypeScript itself, for its real types: the
 * one file, or a module written here when there are several.
 */
const direct = (file: string): string => {
  const names = file.endsWith(".js")
    ? (read(file) ?? "").split("\n").filter((line) => line.trim() && !line.startsWith("//"))
    : [];
  const targets = names.map((line) => /^export .+ from "(.+)";$/.exec(line)?.[1]);
  if (targets.length === 0 || targets.includes(undefined)) return file;
  if (targets.length === 1) return path.resolve(path.dirname(file), targets[0]!);
  const target = output(file, ".ts");
  if (!written.has(target)) {
    written.add(target);
    const text = read(file)!.replaceAll(
      /from "(.+)";$/gm,
      (_, name: string) =>
        `from ${JSON.stringify(from(target, direct(path.resolve(path.dirname(file), name))))};`,
    );
    // The first paragraph is about the `.js`.
    write(target, text.replace(/^(\/\/.*\n)+\n?/, ""));
  }
  return target;
};
/** Where the TSX made from `file` finds what the `.rx` imports as `name`. */
const imported = (file: string, target: string, name: string) => {
  if (!name.startsWith(".") || name.endsWith(".module.css")) return name;
  const found = path.resolve(path.dirname(file), name);
  const inPackage = packaged && path.relative(path.resolve(packaged), found);
  if (inPackage && !inPackage.startsWith("..")) return `${packageName}/${inPackage.replace(/\.\w+$/, "")}`;
  return name.endsWith(".tsx") ? name : from(target, direct(found));
};

const before = new Map(
  globSync("**/*.*", { cwd: out })
    .map((file) => path.join(out, file))
    .filter((file) => path.relative(out, file) !== "watch.ts" && FIXTURE.test(file) === !!flags.fixtures)
    .map((file) => [file, readFileSync(file, "utf8")]),
);
const files = globSync("**/*.rx", { cwd: root })
  .map((file) => path.join(root, file))
  .filter((file) => !file.endsWith(".d.rx") && FIXTURE.test(file) === !!flags.fixtures);
let failed = 0;
for (const file of files) {
  const target = output(file, ".tsx");
  try {
    const made = convert(loadModules(file, read), file, read(file)!, {
      helper: flags.fixtures
        ? from(target, path.resolve("scripts/solid/test/testing.ts"))
        : packageName
          ? `${packageName}/watch`
          : from(target, path.join(out, "watch.ts")),
      fixture: flags.fixtures,
      show: flags.fixtures,
      rewrite: (name) => imported(file, target, name),
    });
    write(target, made.code);
    if (made.css) write(path.join(path.dirname(target), made.cssName!), made.css);
  } catch (error) {
    failed += 1;
    const said = error instanceof Unsupported ? error.message : String(error instanceof Error && error.stack);
    console.log(`${path.relative("", file)}: ${said}`);
  }
}

if (!failed && !flags.fixtures) {
  const functions = path.join(root, "functions.js");
  if (existsSync(functions)) direct(functions);
  const sources = [...written].filter((file) => /\.tsx?$/.test(file));
  const types = settleTypes(sources, flags.solid);
  failed += types.failed;
  for (const [name, text] of types.declarations) write(path.join(out, "types", name), text);
  execFileSync(
    "node_modules/.bin/oxfmt",
    [...written].filter((file) => !file.endsWith(".d.ts")),
  );
}
if (!failed) for (const file of before.keys()) if (!written.has(file)) rmSync(file);

const changed = [...new Set([...before.keys(), ...written])].filter(
  (file) => before.get(file) !== read(file),
);
console.log(`${files.length} modules, ${changed.length} files changed`);
if (flags.check && changed.length > 0) {
  console.log(
    `The SolidJS version was out of date. It is up to date now, so commit it:\n${changed.map((file) => `  ${path.relative("", file)}`).join("\n")}`,
  );
  failed += 1;
}
process.exitCode = failed ? 1 : 0;
