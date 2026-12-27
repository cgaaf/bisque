#!/usr/bin/env node
// Copies the component source into an app, and checks the app's `.rx` files.
//
//   pnpm exec bisque check <file.rx…>     compiles each file with all it imports, in well under a second, and prints
//                                         the compiler's errors. It doesn't check types: that is `rx-tsc`.
//                                         `--emit <module-suffix>` also prints the JavaScript of a module.
//
// ReactiveScript 0.4 resolves an `.rx` import only by relative path, so an app can't import components from
// node_modules. Until it can, the components live in the app's own tree:
//   pnpm exec bisque copy [directory]     default: src/bisque
// Run it again after upgrading the package to refresh the copy. Tests and fixtures are left out.
//
//   pnpm exec bisque solid <from> <to>    writes the SolidJS version of a folder of `.rx`. Its options are in
//                                         ../scripts/solid/generate.ts. It needs `typescript` and `oxfmt` in the app.
//
// The directory is replaced only when every file in it is one this package ships or one the last copy wrote
// (listed in .bisque-copy.json), so a copy is refreshed but a folder holding anything else (the app's own source,
// a file added to the copy) is never deleted.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [command, ...args] = process.argv.slice(2);
if (command === "check" && args.length > 0) process.exit(checkFiles(args));
if (command === "solid") {
  await toSolid();
  process.exit();
}
if (command !== "copy") {
  console.log(
    "usage: bisque copy [directory]   (default: src/bisque)\n       bisque check <file.rx…>\n       bisque solid <from> <to>",
  );
  process.exit(command ? 1 : 0);
}
const [target = "src/bisque"] = args;

/** Node doesn't run TypeScript inside node_modules, and the converter is TypeScript. */
async function toSolid() {
  const { registerHooks, stripTypeScriptTypes } = await import("node:module");
  if (!registerHooks || !stripTypeScriptTypes) {
    console.error("bisque solid needs Node 22.15 or later.");
    process.exit(1);
  }
  const scripts = new URL("../scripts/solid/", import.meta.url).href;
  registerHooks({
    resolve: (name, context, next) =>
      name === "typescript"
        ? next(name, { ...context, parentURL: pathToFileURL(path.resolve("package.json")).href })
        : next(name, context),
    load: (url, context, next) =>
      url.startsWith(scripts) && url.endsWith(".ts")
        ? {
            format: "module",
            shortCircuit: true,
            source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8")),
          }
        : next(url, context),
  });
  process.argv.splice(2, 1);
  await import(`${scripts}generate.ts`);
}

/** The package takes any Solid 2, for the SolidJS version (../solid), so what `.rx` needs is asked for here. */
function checkSolid() {
  let version = "unknown";
  try {
    // As `solid-js` finds it: pnpm keeps it out of the app's own reach unless the app names it.
    const solid = createRequire(path.resolve("package.json")).resolve("solid-js");
    let folder = path.dirname(createRequire(solid).resolve("@solidjs/signals"));
    while (!existsSync(path.join(folder, "package.json"))) folder = path.dirname(folder);
    version = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8")).version;
  } catch {
    // Said below.
  }
  if (version !== "2.0.4")
    console.warn(
      `ReactiveScript 0.4.0 needs @solidjs/signals 2.0.4, and this app's is ${version}: with a newer one an \`effect\` over a list or an object stops running.`,
    );
}

function checkFiles(files) {
  checkSolid();
  const emit = files.indexOf("--emit");
  const suffix = emit < 0 ? undefined : files.splice(emit, 2)[1];
  // The app's compiler, not one of this package's.
  const { app } = createRequire(path.resolve("package.json"))("@reactivescript/compiler");
  let failed = 0;
  for (const file of files) {
    const out = JSON.parse(app(path.resolve(file), "dom", "@solidjs/web", true));
    if (out.diagnostics || out.error) {
      failed = 1;
      if (out.error) console.log(`${file}: ${out.error}`);
      for (const d of out.diagnostics ?? [])
        console.log(
          `${path.relative("", d.file)}:${d.range?.start.line ?? d.line}: error ${d.code} [${d.rule}] ${d.msg}`,
        );
      continue;
    }
    console.log(`ok: ${file}, ${Object.keys(out.modules).length} modules`);
    if (suffix)
      for (const [name, module] of Object.entries(out.modules))
        if (name.endsWith(suffix)) console.log(module.code);
  }
  return failed;
}

const source = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const destination = path.resolve(target);
const skipped = (file) =>
  file.endsWith(".test.ts") ||
  /[\\/]fixtures([\\/]|$)/.test(file) ||
  /[\\/]test([\\/]|$)/.test(file) ||
  file.endsWith(".conform.ts") ||
  file.endsWith("rx.d.ts");

// What the last copy wrote, relative to the copy with `/` separators.
const MANIFEST = ".bisque-copy.json";
function readManifest() {
  try {
    const list = JSON.parse(readFileSync(path.join(destination, MANIFEST), "utf8"));
    return Array.isArray(list) ? list.filter((file) => typeof file === "string") : [];
  } catch {
    return [];
  }
}

function refuse(reason) {
  console.error(`${target}: ${reason} Choose another directory, or remove it yourself.`);
  process.exit(1);
}

// The working directory or a folder above it is never a copy, whatever it holds.
const relative = path.relative(destination, process.cwd());
if (relative === "" || !relative.startsWith("..")) refuse("contains the current directory.");

if (existsSync(destination)) {
  if (!statSync(destination).isDirectory()) refuse("exists and isn't a directory.");
  // Every file in it must be one this version ships or one the last copy wrote (its manifest, so files an
  // upgrade removed don't block the refresh), ignoring what the OS leaves in folders.
  const junk = new Set([".DS_Store", "Thumbs.db", "desktop.ini", MANIFEST]);
  const written = new Set(readManifest());
  const foreign = readdirSync(destination, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && !junk.has(entry.name))
    .map((entry) =>
      path.relative(destination, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .filter((file) => !written.has(file))
    .filter((file) => skipped(path.join(source, file)) || !existsSync(path.join(source, file)));
  if (foreign.length > 0) {
    const listed = foreign.slice(0, 3).join(", ") + (foreign.length > 3 ? ", …" : "");
    refuse(`holds things Bisque doesn't ship (${listed}), so it isn't a copy to replace.`);
  }
  rmSync(destination, { recursive: true });
}
cpSync(source, destination, { recursive: true, filter: (file) => !skipped(file) });
const files = readdirSync(destination, { recursive: true, withFileTypes: true })
  .filter((entry) => !entry.isDirectory())
  .map((entry) =>
    path.relative(destination, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
  )
  .toSorted();
writeFileSync(path.join(destination, MANIFEST), JSON.stringify(files, null, 1) + "\n");

const families = readdirSync(destination, { withFileTypes: true }).filter(
  (entry) => entry.isDirectory() && existsSync(path.join(destination, entry.name, `${entry.name}.rx`)),
);
console.log(`Copied ${families.length} component families to ${target}.`);
console.log(`Import them by relative path, e.g. import { DialogRoot } from "./bisque/dialog/dialog.rx"`);
console.log(`The app needs "exclude": ["**/*.d.rx"] in the tsconfig rx-tsc reads.`);
checkSolid();
