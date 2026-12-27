// `pnpm size [family…]`: what an app downloads for each family, minified and gzipped, without Solid and the
// ReactiveScript runtime. Each is measured alone, so shared code counts for all that use it. An app that uses any
// part of a family loads all of it: the compiler keeps an .rx module whole.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import solid from "@solidjs/vite-plugin";
import { build } from "vite";

const all = readdirSync("src").filter((family) => existsSync(`src/${family}/${family}.rx`));
const families = process.argv.length > 2 ? process.argv.slice(2) : all;
const sizes = {};
for (const family of families) {
  // The compiler reads programs from disk, so the one-line app is a file.
  const app = `${process.cwd()}/src/${family}/size.tmp.rx`;
  const [, part] = /^export component (\w+)/m.exec(readFileSync(`src/${family}/${family}.rx`, "utf8"));
  try {
    writeFileSync(
      app,
      `import { ${part} } from "./${family}.rx"\nexport default component App() { <p>{peek(0)}</p> }\n`,
    );
    // oxlint-disable-next-line no-await-in-loop -- one Vite build at a time
    const { output } = await build({
      configFile: false,
      root: "src",
      logLevel: "error",
      plugins: [
        solid(),
        {
          name: "entry",
          resolveId: (id) => (id === "virtual:entry" ? id : undefined),
          load: (id) =>
            id === "virtual:entry" ? `import App from "${app}"; globalThis.App = App;` : undefined,
        },
      ],
      build: {
        write: false,
        target: "esnext",
        rollupOptions: {
          input: "virtual:entry",
          external: /^(solid-js|@solidjs|@reactivescript|@tanstack)/,
        },
      },
    });
    const code = output.map((file) => file.code ?? "").join("");
    sizes[family] = { "KB gzipped": +(gzipSync(code).length / 1024).toFixed(1) };
  } finally {
    rmSync(app, { force: true });
  }
}
console.table(sizes);
