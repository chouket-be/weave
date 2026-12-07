// Weave Studio's renderer, served by `npm run dev` and built by `npm run build`.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { workspaceAliases } from "./scripts/workspace-sources.mjs";

export default defineConfig({
  resolve: { alias: workspaceAliases(fileURLToPath(new URL(".", import.meta.url))) },
});
