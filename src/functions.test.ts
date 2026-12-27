// @vitest-environment node
import { expect, test } from "vitest";
import { build } from "vite";

test("an app that imports one function gets no code of the others", async () => {
  const kept: string[] = [];
  await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === "virtual:entry" ? id : undefined),
        load: (id) =>
          id === "virtual:entry"
            ? `import { mergeProps } from "${import.meta.dirname}/functions.js"; globalThis.used = mergeProps;`
            : undefined,
        // As in an app: the copy has no `sideEffects: false`, so code that runs as a module loads stays in.
        transform: (code) => ({ code, moduleSideEffects: true }),
        generateBundle(_, bundle) {
          for (const chunk of Object.values(bundle))
            if (chunk.type === "chunk")
              for (const [file, { code }] of Object.entries(chunk.modules)) if (code) kept.push(file);
        },
      },
    ],
    build: {
      write: false,
      rolldownOptions: {
        input: "virtual:entry",
        external: /^(solid-js|@solidjs)/,
      },
    },
  });
  expect(kept.map((file) => file.split("/").pop())).toEqual(["props.ts", "virtual:entry"]);
});
