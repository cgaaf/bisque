// Builds the reference files of the agent skill the package ships: skills/bisque-ui/references/.
//
// pnpm links a dependency's `skills/<name>/` into an app's agent skill directories once the app approves it
// (https://pnpm.io/agent-skills). SKILL.md is written by hand; what it points to is generated here, so the skill
// can't drift from the components:
//   references/components.md   every family, one line each, from its docs page's subtitle
//   references/<family>.md     anatomy, then each part's element, props, data attributes and CSS variables,
//                              from docs/generated/api/<family>.json (pnpm gen:api) and docs/demos/<family>/anatomy.rx.txt,
//                              the functions that give a part's props, and those of src/functions.js for the family
//   references/functions.md    the rest of src/functions.js, and src/primitives/
// The guides beside them, skills/bisque-ui/guides/, are written by hand like SKILL.md.
// `--check` also compiles the programs in SKILL.md and the guides. SKILL.md's frontmatter is checked against the Agent
// Skills specification (https://agentskills.io/specification).
//
//   node scripts/gen-skill.mjs           write the files
//   node scripts/gen-skill.mjs --check   fail if a file is out of date or SKILL.md's frontmatter is invalid
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { functionBlock, functions, primitives } from "./skill-functions.mjs";

const root = new URL("..", import.meta.url).pathname;
const skillName = "bisque-ui";
const skillDir = join(root, "skills", skillName);
const out = join(skillDir, "references");
const apiDir = join(root, "docs/generated/api");
const check = process.argv.includes("--check");
const problems = [];

// SKILL.md frontmatter: `name` matches the directory, 1-64 of a-z, 0-9 and single inner hyphens; `description`
// 1-1024 characters.
const skill = readFileSync(join(skillDir, "SKILL.md"), "utf8");
const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(skill)?.[1] ?? "";
const field = (key) => new RegExp(`^${key}:\\s*(.*)$`, "m").exec(frontmatter)?.[1]?.trim() ?? "";
const name = field("name");
const description = field("description").replace(/^"(.*)"$/, "$1");
if (name !== skillName) problems.push(`SKILL.md: name is "${name}", must be "${skillName}" (its directory)`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64)
  problems.push(`SKILL.md: invalid name "${name}"`);
if (description.length < 1 || description.length > 1024)
  problems.push(`SKILL.md: description must be 1-1024 characters, is ${description.length}`);
if (skill.split("\n").length > 500)
  problems.push("SKILL.md: keep it under 500 lines; move detail to references/");

const families = readdirSync(apiDir)
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.slice(0, -".json".length))
  .toSorted();

const cell = (text) => (text ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
const code = (text) => (text ? `\`${cell(text)}\`` : "");

function subtitle(family) {
  const page = join(root, "docs/pages/components", `${family}.rx`);
  if (!existsSync(page)) return { title: family, subtitle: "" };
  const source = readFileSync(page, "utf8");
  return {
    title: /title="([^"]*)"/.exec(source)?.[1] ?? family,
    subtitle: /subtitle="([^"]*)"/.exec(source)?.[1] ?? "",
  };
}

/** The functions a family's files export, with the contexts to read first. */
function familyFunctions(family, { parts, functions: list }) {
  const said = new Set(parts.map((part) => part.description));
  if (list.length === 0) return [];
  const where = (file) => (file === `${family}/${family}.rx` ? "" : `, from \`<copy>/${file}\``);
  const contexts = new Map(list.flatMap((fn) => fn.contexts.map((context) => [context.name, context])));
  const types = new Map(list.flatMap((fn) => fn.types.map((type) => [type.name, type.text])));
  return [
    "## On an element of your own",
    "",
    "Functions that return what a part spreads on its element, and others the family exports: see",
    "[composition](../guides/composition.md). To change a part that has none here, wrap it.",
    "",
    ...[...contexts.values()].map(
      ({ name: context, type, file }) => `- \`${type}\` is \`use ${context}\`${where(file)}.`,
    ),
    ...list.map(
      (fn) =>
        `- \`${fn.name}(${fn.params})\`${where(fn.file)}${fn.description && !said.has(fn.description) ? `: ${fn.description}` : ""}`,
    ),
    ...(types.size
      ? ["", "```ts", ...[...types].map(([type, text]) => `type ${type} = ${text}`), "```"]
      : []),
    "",
  ];
}

function familyPage(family) {
  const api = JSON.parse(readFileSync(join(apiDir, `${family}.json`), "utf8"));
  const { title, subtitle: summary } = subtitle(family);
  const anatomyFile = join(root, "docs/demos", family, "anatomy.rx.txt");
  const lines = [`# ${title}`, "", summary, ""];
  lines.push(
    `Source after \`bisque copy\`: \`<copy>/${family}/${family}.rx\`. Parts, contexts, functions and props types are its named exports, other types those of \`<copy>/types.rx\`.`,
    "",
  );
  if (existsSync(anatomyFile)) {
    lines.push("## Anatomy", "", "```rx", readFileSync(anatomyFile, "utf8").trimEnd(), "```", "");
  }
  for (const part of api.parts) {
    lines.push(`## ${part.name}`, "");
    const element = part.element ? `Renders \`<${part.element}>\`. ` : "Renders no element of its own. ";
    lines.push(`${element}${part.description ?? ""}`.trim(), "");
    if (part.type) lines.push(`Props type: \`${part.type}\``, "");
    if (part.props.length > 0) {
      lines.push("| Prop | Type | Default | Description |", "| --- | --- | --- | --- |");
      for (const prop of part.props) {
        const label = prop.required ? `${code(prop.name)} (required)` : code(prop.name);
        lines.push(`| ${label} | ${code(prop.type)} | ${code(prop.default)} | ${cell(prop.description)} |`);
      }
      lines.push("");
    }
    if (part.dataAttributes.length > 0) {
      lines.push("| Data attribute | Meaning |", "| --- | --- |");
      for (const attribute of part.dataAttributes)
        lines.push(`| ${code(attribute.name)} | ${cell(attribute.description)} |`);
      lines.push("");
    }
    if (part.cssVariables.length > 0) {
      lines.push("| CSS variable | Meaning |", "| --- | --- |");
      for (const variable of part.cssVariables)
        lines.push(`| ${code(variable.name)} | ${cell(variable.description)} |`);
      lines.push("");
    }
  }
  lines.push(...familyFunctions(family, api));
  const own = functions.filter((fn) => fn.module === family);
  if (own.length > 0) lines.push("## Functions", "", "From `<copy>/functions.js`:", "", functionBlock(own));
  return (
    lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n"
  );
}

function index() {
  const lines = [
    "# Components",
    "",
    "Import a family's parts from `<copy>/<family>/<family>.rx`. Read the family's own reference before using it.",
    "",
    "| Family | What it is | Reference |",
    "| --- | --- | --- |",
  ];
  for (const family of families) {
    const { title, subtitle: summary } = subtitle(family);
    lines.push(`| ${title} | ${cell(summary)} | [${family}.md](${family}.md) |`);
  }
  return lines.join("\n") + "\n";
}

function functionsPage() {
  const elsewhere = Map.groupBy(
    functions.filter((fn) => families.includes(fn.module)),
    (fn) => fn.module,
  );
  return [
    "# Functions and primitives",
    "",
    "They render nothing: see [custom widgets](../guides/custom-widgets.md). Bind every call that starts with `create` to a name in a component. Pass every argument: in `.rx`",
    "none can be left out, so pass `undefined` or `{}` for what you don't need.",
    "",
    "## `<copy>/functions.js`",
    "",
    functionBlock(functions.filter((fn) => !families.includes(fn.module))),
    "",
    "In a component's own reference:",
    "",
    ...[...elsewhere].map(
      ([family, list]) => `- [${family}.md](${family}.md): ${list.map((fn) => code(fn.name)).join(", ")}`,
    ),
    ...["icon-picker", "long-list"].flatMap((demo) => [
      "",
      `## Example: ${demo.replace("-", " ")}`,
      "",
      "```rx",
      readFileSync(join(root, `docs/demos/handbook/${demo}.rx`), "utf8")
        .replaceAll("../../../src/", "./bisque/")
        .trimEnd(),
      "```",
    ]),
    ...primitives.flatMap(({ file, intro, block }) => ["", `## \`<copy>/${file}\``, "", intro, "", block]),
    "",
  ].join("\n");
}

const files = new Map([
  ["components.md", index()],
  ["functions.md", functionsPage()],
]);
for (const family of families) files.set(`${family}.md`, familyPage(family));

// The programs in what is written by hand compile. `./bisque/` is the copy, so they are tried from a folder in src/.
function checkPrograms() {
  const { app } = createRequire(import.meta.url)("@reactivescript/compiler");
  const trial = join(root, "src/skill.tmp");
  const guides = readdirSync(join(skillDir, "guides")).map((file) => `guides/${file}`);
  mkdirSync(trial, { recursive: true });
  try {
    for (const file of ["SKILL.md", ...guides]) {
      const text = readFileSync(join(skillDir, file), "utf8");
      for (const [, program] of text.matchAll(/```rx\n(import [\s\S]*?)```/g)) {
        const entry = join(trial, "program.rx");
        writeFileSync(entry, program.replaceAll("./bisque/", "../"));
        const found = JSON.parse(app(entry, "dom", "@solidjs/web", true)).diagnostics ?? [];
        for (const { code: rule, msg } of found) problems.push(`${file}: ${rule} ${msg}`);
      }
    }
  } finally {
    rmSync(trial, { recursive: true });
  }
}

if (check) {
  checkPrograms();
  for (const [file, content] of files) {
    const path = join(out, file);
    if (!existsSync(path) || readFileSync(path, "utf8") !== content)
      problems.push(`skills/${skillName}/references/${file} is out of date: run pnpm gen:api`);
  }
  if (existsSync(out))
    for (const file of readdirSync(out))
      if (!files.has(file))
        problems.push(`skills/${skillName}/references/${file} is stale: run pnpm gen:api`);
} else {
  if (existsSync(out)) rmSync(out, { recursive: true });
  mkdirSync(out, { recursive: true });
  for (const [file, content] of files) writeFileSync(join(out, file), content);
  console.log(`Wrote ${files.size} files to skills/${skillName}/references.`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
