// Bisque's own unit tests, on the SolidJS version. See vitest.browser.config.ts.
import solid from "@solidjs/vite-plugin";
import path from "node:path";
import { defineConfig } from "vitest/config";
import base from "../../vite.config.ts";
import { onSolid } from "./test/on-solid.ts";

const top = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: import.meta.dirname,
  resolve: { ...base.resolve, dedupe: ["solid-js", "@solidjs/web", "@solidjs/signals"] },
  plugins: [onSolid(), solid()],
  test: {
    ...base.test,
    dir: top,
    include: ["src/**/*.test.ts", "scripts/solid/test/*.test.{ts,tsx}"],
    // What is in `test` is about ReactiveScript itself.
    exclude: [...(base.test?.exclude ?? []), "src/test/**"],
    setupFiles: [path.join(top, "src/test/setup.ts")],
    // Solid's own packages too, or a test and a component would each load one.
    server: { deps: { inline: [/solid/] } },
  },
});
