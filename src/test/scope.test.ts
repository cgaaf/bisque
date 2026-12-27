import { globSync, readFileSync } from "node:fs";
import { runInThisContext } from "node:vm";
import solid from "@solidjs/vite-plugin";
import { expect, test, vi } from "vitest";
import { build } from "vite";

const attribute = (id: string, name: string) =>
  document.querySelector(`[data-testid=${id}]`)!.getAttribute(name);

// ReactiveScript 0.4 gives a component a scope of its own in development only: in a production build, `provide`
// reaches the component's later siblings too. Every other test runs the development build.
test("in a production build, a context doesn't reach what follows its provider", async () => {
  vi.stubEnv("NODE_ENV", "production");
  let code = "";
  await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      solid(),
      {
        name: "entry",
        resolveId: (id) => (id === "virtual:entry" ? id : undefined),
        load: (id) =>
          id === "virtual:entry"
            ? `import { createApp } from "@reactivescript/runtime";
               import main from "${import.meta.dirname}/fixtures/scope.rx";
               const app = createApp({ root: document.body }); app.mount(main(app));`
            : undefined,
        generateBundle(_, bundle) {
          for (const chunk of Object.values(bundle)) if (chunk.type === "chunk") code += chunk.code;
        },
      },
    ],
    build: { write: false, rolldownOptions: { input: "virtual:entry", output: { format: "iife" } } },
  });
  vi.unstubAllEnvs();
  runInThisContext(code);

  expect(attribute("inside", "id")).toMatch(/field-control/);
  expect(attribute("after", "id")).toBeNull();
  expect(attribute("outer", "aria-controls")).not.toBe(attribute("inner", "aria-controls"));
});

test("every `provide` is in a scope of its own", () => {
  const bare = globSync("src/**/*.rx", { exclude: ["**/fixtures/**"] }).flatMap(
    (file) => readFileSync(file, "utf8").match(/^ {2}provide \w+/gm) ?? [],
  );
  // Options read theirs only inside themselves, and a scope for each costs a tenth of a long list's opening.
  expect(bare.map((line) => line.trim().split(" ")[1]).toSorted()).toEqual([
    "comboboxItemState",
    "listboxItemState",
    "selectItemState",
  ]);
});
