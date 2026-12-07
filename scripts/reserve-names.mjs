#!/usr/bin/env node
// Prepares one 0.0.0 placeholder per published package in a temporary folder, for the maintainer to
// publish by hand: npm links a trusted publisher only to a package that already exists
// (RELEASING.md, DECISIONS D26). The placeholders carry no provenance, since they are published
// from a machine, and the release workflow never publishes 0.0.0. Publishes nothing itself.
import { copyFile, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { publishablePackages } from "./unpublished.mjs";

const docs = "https://weave.chouket.be/docs/";

export async function reserveNames(destination) {
  const folders = [];
  for (const { name, license, repository, dir } of await publishablePackages()) {
    const folder = join(destination, name.replace("@chouket/", ""));
    await mkdir(folder, { recursive: true });
    const manifest = {
      name,
      version: "0.0.0",
      description: `Reserved for Weave. See ${docs}`,
      license,
      repository,
      // A scoped package is private by default on its first publish.
      publishConfig: { access: "public" },
    };
    await writeFile(join(folder, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
    await writeFile(join(folder, "README.md"), `Reserved for Weave. See ${docs}\n`);
    // "SEE LICENSE IN <file>" must name a file that the archive contains.
    const licenseFile = license.match(/^SEE LICENSE IN (.+)$/)?.[1];
    if (licenseFile) await copyFile(join(dir, licenseFile), join(folder, licenseFile));
    folders.push(folder);
  }
  return folders;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const destination = await mkdtemp(join(tmpdir(), "weave-reserve-"));
  const folders = await reserveNames(destination);
  console.log(`Placeholders in ${destination}:`);
  for (const folder of folders) console.log(`  ${folder}`);
}
