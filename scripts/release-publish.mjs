// Publishes the public packages one at a time, dependencies first, and waits until each version is visible on
// the registry before publishing the next, so no package can be installed before its exact dependencies exist.
// Then tags the release (`changeset tag` prints the "New tag:" lines the release action reads).
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { publishablePackages, registryHas } from "./unpublished.mjs";

const run = promisify(execFile);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

/** Orders packages so that each comes after the packages of the list it depends on or is built from (devDependencies). */
export function dependencyOrder(packages) {
  const names = new Set(packages.map(({ name }) => name));
  const needs = (pkg) =>
    Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies, ...pkg.devDependencies }).filter(
      (name) => names.has(name),
    );
  const ordered = [];
  const visiting = new Set();
  const visit = (pkg) => {
    if (ordered.includes(pkg)) return;
    if (visiting.has(pkg)) throw Error(`Dependency cycle through ${pkg.name}`);
    visiting.add(pkg);
    for (const name of needs(pkg)) visit(packages.find((candidate) => candidate.name === name));
    visiting.delete(pkg);
    ordered.push(pkg);
  };
  [...packages].sort((a, b) => a.name.localeCompare(b.name)).forEach(visit);
  return ordered;
}

// npm says a new version "may take a few minutes to become available": the first release needed more than 150 s.
export async function waitForRegistry(spec, has = registryHas, { attempts = 90, delay = 10000 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (await has(spec)) return;
    await sleep(delay);
  }
  throw Error(`${spec} is still not on the registry after publishing`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const packages = await publishablePackages();
  const manifests = await Promise.all(
    packages.map(async ({ dir }) => ({ ...JSON.parse(await readFile(join(dir, "package.json"), "utf8")), dir })),
  );
  for (const { name, version, dir } of dependencyOrder(manifests)) {
    if (version === "0.0.0" || (await registryHas(`${name}@${version}`))) continue;
    console.log(`Publishing ${name}@${version}`);
    const { stdout, stderr } = await run(npm, ["publish", "--access", "public"], { cwd: dir, shell: process.platform === "win32" });
    process.stdout.write(stdout);
    process.stderr.write(stderr);
    await waitForRegistry(`${name}@${version}`);
  }
  const tagged = await run(npm, ["exec", "--", "changeset", "tag"], { shell: process.platform === "win32" });
  process.stdout.write(tagged.stdout);
  process.stderr.write(tagged.stderr);
}
