// Release check: installs the published packages from the npm registry into an empty project, with an empty
// cache, retrying while the registry propagates. Fails when an exact dependency cannot be found.
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { publishablePackages } from "./unpublished.mjs";

const run = promisify(execFile);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

export async function installFromRegistry(specs, { attempts = 10, delay = 15000 } = {}) {
  const project = await mkdtemp(join(tmpdir(), "weave-registry-"));
  try {
    await writeFile(join(project, "package.json"), '{"name":"registry-check","private":true}\n');
    let last;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        await run(npm, ["install", "--no-audit", "--no-fund", "--cache", join(project, ".cache"), "react", "react-dom", ...specs], {
          cwd: project,
          shell: process.platform === "win32",
        });
        return;
      } catch (error) {
        last = error;
        console.log(`Attempt ${attempt}/${attempts} failed: ${String(error.stderr).split("\n").find((line) => line.includes("npm error")) ?? error.message}`);
        await sleep(delay);
      }
    }
    throw last;
  } finally {
    await rm(project, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const specs = (await publishablePackages()).filter(({ version }) => version !== "0.0.0").map(({ name, version }) => `${name}@${version}`);
  await installFromRegistry(specs);
  console.log(`Installed from the registry: ${specs.join(", ")}`);
}
