// Inside the repository, every published entry of a compiled package resolves to its source file.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compiledPackages, workspaceAliases, workspaceSources } from "../scripts/workspace-sources.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

test("every published entry of a compiled package has a source file", () => {
  const published = [];
  for (const dir of compiledPackages) {
    const { name, exports } = read(`packages/${dir}/package.json`);
    for (const key of Object.keys(exports)) {
      if (key !== "./package.json") published.push(name + key.slice(1));
    }
  }
  assert.deepEqual(Object.keys(workspaceSources).sort(), published.sort());
  for (const [specifier, file] of Object.entries(workspaceSources)) {
    assert.ok(existsSync(join(root, file)), `${specifier} → ${file} is missing`);
  }
});

test("TypeScript resolves the same sources as Vite", () => {
  const { paths } = read("tsconfig.json").compilerOptions;
  const expected = Object.fromEntries(
    Object.entries(workspaceSources)
      .filter(([, file]) => /\.(tsx?|mjs)$/.test(file))
      .map(([specifier, file]) => [specifier, ["./" + file]]),
  );
  assert.deepEqual(paths, expected);
});

test("Vite aliases match whole specifiers, longest first", () => {
  const aliases = workspaceAliases(root);
  assert.equal(aliases.length, Object.keys(workspaceSources).length);
  const ui = aliases.find(({ find }) => find.test("@chouket/weave-ui"));
  assert.ok(!ui.find.test("@chouket/weave-ui/components"), "a package alias must not swallow its subpaths");
  assert.ok(aliases.find(({ find }) => find.test("@chouket/weave-ui/studio.css?inline")), "a query keeps the alias");
});
