import { defineConfig } from "@playwright/test";

// Browser tests of the component guide and showroom (Axe in both themes, keyboard).
export default defineConfig({
  testDir: "./test/browser",
  testMatch: "**/*.spec.mjs",
  use: { baseURL: "http://127.0.0.1:4174" },
  webServer: {
    // The built site resolves the guide's workspace paths (packages/ui, packages/brand).
    command:
      "npm run build:docs && npx vite preview --config apps/docs/vite.config.mjs --host 127.0.0.1 --port 4174 --strictPort",
    url: "http://127.0.0.1:4174/docs/components/ui.html",
    reuseExistingServer: !process.env.CI,
  },
});
