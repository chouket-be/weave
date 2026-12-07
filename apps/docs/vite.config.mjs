import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { readApiReference } from "../../scripts/docs-api.mjs";
import { workspaceAliases } from "../../scripts/workspace-sources.mjs";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  publicDir: false,
  plugins: [
    {
      name: "weave-api-reference",
      resolveId(id) {
        if (id === "virtual:weave-api") return "\0virtual:weave-api";
      },
      async load(id) {
        if (id === "\0virtual:weave-api") {
          return `export default ${JSON.stringify(await readApiReference())};`;
        }
      },
    },
  ],
  build: {
    outDir: "../../dist-docs",
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(
        [
          "index",
          "components/index",
          "components/app",
          "components/ui",
          "components/ui-primitives",
          "components/ui-locales",
        ].map((name) => [name, fileURLToPath(new URL(`${name}.html`, import.meta.url))]),
      ),
    },
  },
  resolve: {
    alias: workspaceAliases(fileURLToPath(new URL("../..", import.meta.url))),
    dedupe: ["react", "react-dom"],
  },
});
