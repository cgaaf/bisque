// Runs the library's own tests on the SolidJS version: a test's import of an `.rx` file, and of the mount helper, is
// answered with the generated counterpart. The tests themselves are the ones ReactiveScript's version passes.
import { existsSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
const root = path.resolve(import.meta.dirname, "..");
export const onSolid = (): Plugin => ({
  name: "bisque-on-solid",
  enforce: "pre",
  resolveId(id, from) {
    if (!from || !id.startsWith(".")) return;
    const target = path.resolve(path.dirname(from.split("?")[0]), id);
    if (target === path.join(root, "src/test/browser.ts") || target === path.join(root, "src/test/mount.ts"))
      return `\0${path.basename(target)}`;
    if (!target.endsWith(".rx")) return;
    const tsx = path
      .join(root, "solid", path.relative(path.join(root, "src"), target))
      .replace(/\.rx$/, ".tsx");
    if (!existsSync(tsx)) throw new Error(`not converted: ${path.relative(root, target)}`);
    return tsx;
  },
  load(id) {
    const helper = JSON.stringify(path.join(root, "solid/mount.ts"));
    if (id === "\0browser.ts")
      return `import { mountWith, cleanup } from ${helper}; import { afterEach } from "vitest"; import { userEvent } from "vitest/browser"; export { flush } from "solid-js"; export const mount = mountWith(() => userEvent); afterEach(cleanup); export const frame = () => new Promise((r) => requestAnimationFrame(() => r())); export const popupOf = (t) => document.getElementById(t.getAttribute("aria-controls"));`;
    if (id === "\0mount.ts")
      return `import { mountWith, cleanup } from ${helper}; import userEvent from "@testing-library/user-event"; export { flush } from "solid-js"; export { cleanup }; export const mount = mountWith(() => userEvent.setup());`;
  },
});
