// Runs the library's own tests on the SolidJS version: a test's import of an `.rx` file, and of what puts it on the page,
// is answered with the counterpart. The tests themselves are the ones ReactiveScript's version passes.
import { existsSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

const top = path.resolve(import.meta.dirname, "../../..");
const source = path.join(top, "src");

export const onSolid = (): Plugin => ({
  name: "bisque-on-solid",
  enforce: "pre",
  resolveId(id, importer) {
    if (!importer || !id.startsWith(".")) return;
    const target = path.resolve(path.dirname(importer.split("?")[0]), id);
    if (target === path.join(source, "test/render.ts")) return path.join(import.meta.dirname, "render.ts");
    if (!target.endsWith(".rx")) return;
    const converted = path.join(top, "solid", path.relative(source, target)).replace(/\.rx$/, ".tsx");
    if (!existsSync(converted)) throw new Error(`not converted: ${path.relative(top, target)}`);
    return converted;
  },
});
