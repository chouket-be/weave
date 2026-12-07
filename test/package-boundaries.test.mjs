// Each package only reaches other code through declared dependencies and their exports.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { builtinModules } from "node:module";

const root = fileURLToPath(new URL("..", import.meta.url));
const packagesDir = join(root, "packages");
const manifests = Object.fromEntries(
  readdirSync(packagesDir).map((name) => {
    const manifest = JSON.parse(readFileSync(join(packagesDir, name, "package.json"), "utf8"));
    return [manifest.name, { dir: join(packagesDir, name), manifest }];
  }),
);
const specifiers = [
  /\bfrom\s+["']([^"']+)["']/g,
  /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  /^\s*import\s+["']([^"']+)["']/gm,
  /@import\s+["']([^"']+)["']/g,
  /url\(\s*["']?(?!data:|#|https?:)([^"')]+)["']?\s*\)/g,
];

function exported(target, subpath) {
  const exports = target.manifest.exports ?? {};
  const key = subpath ? "./" + subpath : ".";
  if (key in exports) return true;
  return Object.keys(exports).some((pattern) => pattern.endsWith("*") && key.startsWith(pattern.slice(0, -1)));
}

test("packages import only declared dependencies through their exports", () => {
  const problems = [];
  for (const [name, { dir, manifest }] of Object.entries(manifests)) {
    const declared = new Set(
      Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies, ...manifest.optionalDependencies }),
    );
    for (const entry of readdirSync(dir, { recursive: true })) {
      const file = join(dir, String(entry));
      if (/(^|[\\/])(node_modules|dist|test)([\\/]|$)/.test(String(entry))) continue;
      if (!/\.(tsx?|mjs|js|css)$/.test(file)) continue;
      const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const pattern of specifiers) {
        for (const [, spec] of source.matchAll(pattern)) {
          const where = `${relative(root, file)}: ${spec}`;
          if (spec.startsWith(".")) {
            const target = resolve(dirname(file), spec.split("?")[0]);
            if (target !== dir && !target.startsWith(dir + sep)) problems.push(`${where} leaves ${name}`);
            continue;
          }
          if (spec.startsWith("/") || spec.startsWith("node:") || builtinModules.includes(spec)) continue;
          const parts = spec.split("?")[0].split("/");
          const pkg = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
          const subpath = parts.slice(spec.startsWith("@") ? 2 : 1).join("/");
          if (pkg === name) continue;
          if (!declared.has(pkg)) problems.push(`${where} is not declared by ${name}`);
          else if (manifests[pkg] && !exported(manifests[pkg], subpath)) problems.push(`${where} is not exported by ${pkg}`);
        }
      }
    }
  }
  assert.deepEqual(problems, []);
});

test("every declared export of a package exists", () => {
  const missing = [];
  for (const [name, { dir, manifest }] of Object.entries(manifests)) {
    for (const [key, target] of Object.entries(manifest.exports ?? {})) {
      if (typeof target !== "string" || target.includes("*")) continue;
      if (!existsSync(join(dir, target))) missing.push(`${name} ${key} → ${target}`);
    }
  }
  assert.deepEqual(missing, []);
});
