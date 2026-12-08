// Weave Studio's renderer, served by `npm run dev` and built by `npm run build`.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { workspaceAliases } from "./scripts/workspace-sources.mjs";

export default defineConfig({
  // The "use client" directive of Weave UI's interactive module only matters in the published package.
  build: {
    rolldownOptions: {
      onwarn: (warning, defaultHandler) => {
        if (warning.code !== "MODULE_LEVEL_DIRECTIVE") defaultHandler(warning);
      },
    },
  },
  resolve: { alias: workspaceAliases(fileURLToPath(new URL(".", import.meta.url))) },
});
