import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import path from "node:path";
import { defineConfig } from "vitest/config";
import { onSolid } from "./vitest.shared.ts";
export default defineConfig({
  root: path.resolve(import.meta.dirname, ".."),
  plugins: [onSolid(), solid()],
  optimizeDeps: {
    entries: [],
    include: [
      "solid-js/internal",
      "solid-js",
      "solid-js/attribution",
      "@solidjs/web",
      "@testing-library/dom",
      "temporal-polyfill/full/global",
      "fast-check",
    ],
  },
  test: {
    include: ["src/**/*.browser.test.ts"],
    // A fixture keeps its styles in a CSS module, which Vitest leaves out unless told.
    css: true,
    setupFiles: ["src/test/browser-setup.ts"],
    fsModuleCache: false,
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: "chromium" }],
    },
  },
});
