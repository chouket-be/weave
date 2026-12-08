// Published entries of the compiled packages and the source files the repository uses in their place.
// The published `exports` point to `dist/`; the documentation and the tests read the
// sources through Vite aliases and TypeScript `paths`, so hot reload keeps working.
import { resolve } from "node:path";

export const compiledPackages = ["runtime", "ui", "server"];

export const workspaceSources = {
  "@chouket/weave": "packages/runtime/index.ts",
  "@chouket/weave/node": "packages/runtime/node.mjs",
  "@chouket/weave-ui": "packages/ui/Page.tsx",
  "@chouket/weave-ui/components": "packages/ui/components.tsx",
  "@chouket/weave-ui/studio": "packages/ui/StudioWorkspace.tsx",
  "@chouket/weave-ui/documentation": "packages/ui/DocumentationArticle.tsx",
  "@chouket/weave-ui/styles.css": "packages/ui/theme.css",
  "@chouket/weave-ui/foundation.css": "packages/ui/styles/index.css",
  "@chouket/weave-ui/studio.css": "packages/ui/studio.css",
  "@chouket/weave-ui/documentation.css": "packages/ui/documentation.css",
  "@chouket/weave-ui/icons.svg": "packages/ui/icons.svg",
  "@chouket/weave-server": "packages/server/index.mjs",
};

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Vite `resolve.alias` entries: whole specifiers (an optional query is kept), longest first. */
export function workspaceAliases(root) {
  return Object.entries(workspaceSources)
    .sort(([a], [b]) => b.length - a.length)
    .map(([specifier, file]) => ({
      find: new RegExp(`^${escape(specifier)}(?=\\?|$)`),
      replacement: resolve(root, file),
    }));
}
