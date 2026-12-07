// Release workflow helper: is there a package version in the repository that npm does not have yet?
// Writes `publish=true` (or false) to $GITHUB_OUTPUT. A registry error other than "not found" fails.
import { execFile } from "node:child_process";
import { appendFile, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);

/** The non-private packages of `packages/`. */
export async function publishablePackages() {
  const found = [];
  for (const dir of await readdir(join(root, "packages"))) {
    const manifest = JSON.parse(await readFile(join(root, "packages", dir, "package.json"), "utf8"));
    if (manifest.private) continue;
    const { name, version, license, repository } = manifest;
    found.push({ name, version, license, repository, dir: join(root, "packages", dir) });
  }
  return found;
}

/** True when the exact version exists on the registry, false when npm answers "not found". */
export async function registryHas(spec) {
  try {
    await run(process.platform === "win32" ? "npm.cmd" : "npm", ["view", spec, "version"], {
      shell: process.platform === "win32",
    });
    return true;
  } catch (error) {
    if (/\bE404\b/.test(String(error.stderr))) return false;
    throw error;
  }
}

export async function unpublishedPackages(packages, has = registryHas) {
  const missing = [];
  for (const { name, version } of packages) {
    // 0.0.0 is the name reservation, published by hand before trusted publishing exists.
    if (version === "0.0.0") continue;
    if (!(await has(`${name}@${version}`))) missing.push(`${name}@${version}`);
  }
  return missing;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const missing = await unpublishedPackages(await publishablePackages());
  console.log(missing.length ? `Not on npm yet: ${missing.join(", ")}` : "Every package version is on npm.");
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `publish=${missing.length > 0}\n`);
}
