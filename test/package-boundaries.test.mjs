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

// A package's browser client (`client/`) is bundled at build time: it may import build-time
// devDependencies, which runtime sources may not.
test("packages import only declared dependencies through their exports", () => {
  const problems = [];
  for (const [name, { dir, manifest }] of Object.entries(manifests)) {
    const runtime = new Set(
      Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies, ...manifest.optionalDependencies }),
    );
    const bundled = new Set([...runtime, ...Object.keys(manifest.devDependencies ?? {})]);
    for (const entry of readdirSync(dir, { recursive: true })) {
      const file = join(dir, String(entry));
      if (/(^|[\\/])(node_modules|dist|test)([\\/]|$)/.test(String(entry))) continue;
      if (!/\.(tsx?|mjs|js|css)$/.test(file)) continue;
      const declared = /^client[\\/]/.test(String(entry)) ? bundled : runtime;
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

test("the engine keeps Node-only code under @chouket/weave/node", () => {
  const { manifest } = manifests["@chouket/weave"];
  const subpaths = Object.keys(manifest.exports);
  assert.ok(subpaths.includes("./node"), "missing ./node");
  for (const old of ["./project", "./interaction", "./composition", "./files", "./extensions"]) {
    assert.ok(!subpaths.includes(old), `${old} is still exported`);
  }
  assert.equal(manifest.dependencies?.vite, undefined, "vite must not be a hard dependency");
  assert.equal(manifest.peerDependencies?.vite, "^8.0.0");
  assert.deepEqual(manifest.peerDependenciesMeta?.vite, { optional: true });
});

test("Weave UI accepts any React 19 and has no transition alias", () => {
  const { manifest } = manifests["@chouket/weave-ui"];
  assert.deepEqual(manifest.peerDependencies, { react: "^19.0.0", "react-dom": "^19.0.0" });
  assert.ok(!("./chouket" in manifest.exports), "./chouket alias is still exported");
});

test("the packages share one version and depend on that exact version", () => {
  const problems = [];
  // Changesets raises the versions together (fixed group): compare them to each other.
  const versions = new Set(Object.values(manifests).map(({ manifest }) => manifest.version));
  if (versions.size !== 1) problems.push(`versions differ: ${[...versions].join(", ")}`);
  for (const [name, { manifest }] of Object.entries(manifests)) {
    for (const [dep, range] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
      if (manifests[dep] && range !== manifest.version) problems.push(`${name} → ${dep}@${range}`);
    }
  }
  assert.deepEqual(problems, []);
});
