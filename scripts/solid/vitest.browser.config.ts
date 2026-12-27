// Bisque's own browser tests, on the SolidJS version and the newer Solid installed beside this file: every import of
// Solid is answered from this folder, the root.
import solid from "@solidjs/vite-plugin";
import path from "node:path";
import { defineConfig } from "vitest/config";
import base from "../../vitest.browser.config.ts";
import { onSolid } from "./test/on-solid.ts";

const top = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: import.meta.dirname,
  resolve: { dedupe: ["solid-js", "@solidjs/web", "@solidjs/signals"] },
  server: { fs: { allow: [top] } },
  plugins: [onSolid(), solid()],
  // Found only when a test first imports them, they reload the page under the tests that are running.
  optimizeDeps: {
    entries: [],
    include: [
      "solid-js",
      "solid-js/internal",
      "solid-js/attribution",
      "@solidjs/web",
      "@testing-library/dom",
      "temporal-polyfill/full/global",
      "fast-check",
    ],
  },
  test: {
    ...base.test,
    dir: path.join(top, "src"),
    include: ["**/*.browser.test.ts"],
    setupFiles: [path.join(top, "src/test/browser-setup.ts")],
    // A fixture keeps its styles in a CSS module, which Vitest leaves out unless told.
    css: true,
  },
});
