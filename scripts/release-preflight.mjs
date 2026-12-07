#!/usr/bin/env node
// Run on the maintainer's machine before merging "Version packages": scans the exact archives npm
// would publish for private references (the check:public sources) and for secrets (gitleaks), then
// prints the versions to be published. Not run in CI: the term list lives outside the repository.
// Exits 1 on a hit or a leak, 2 when a source or gitleaks is missing.
import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { extract, packPackages } from "./pack-check.mjs";
import { loadPrivateSources, PrivateSourceError, privateTermMatcher, scanFiles } from "./private-terms.mjs";

const run = promisify(execFile);

async function filesUnder(dir) {
  const files = [];
  for (const entry of await readdir(dir, { recursive: true })) {
    if ((await stat(join(dir, String(entry)))).isFile()) files.push(String(entry).replaceAll("\\", "/"));
  }
  return files.sort();
}

async function main() {
  let findTerms, sources;
  try {
    sources = loadPrivateSources();
    findTerms = privateTermMatcher(sources);
  } catch (error) {
    if (!(error instanceof PrivateSourceError)) throw error;
    console.error(error.message);
    return 2;
  }
  try {
    await run("gitleaks", ["version"]);
  } catch {
    console.error("gitleaks is required for the release preflight and was not found on PATH.");
    return 2;
  }

  const work = await mkdtemp(join(tmpdir(), "weave-preflight-"));
  try {
    const archives = await packPackages(join(work, "archives"));
    let problems = 0;
    for (const archive of archives) {
      const dir = await extract(archive.file, join(work, "extracted", archive.name.replace("/", "-")));
      const files = await filesUnder(dir);
      const hits = await scanFiles(files, dir, findTerms);
      for (const hit of hits) console.log(`${archive.name}: ${hit}`);
      problems += hits.length;
      try {
        await run("gitleaks", ["dir", "--no-banner", "--redact", dir], { maxBuffer: 16 * 1024 * 1024 });
      } catch (error) {
        console.log(`${archive.name}: gitleaks found leaks\n${error.stdout}${error.stderr}`);
        problems++;
      }
      console.log(`${archive.name}@${archive.version}: ${files.length} files scanned`);
    }
    console.log(`${sources.repoNames.length} private repositories and ${sources.fileLines.length} list lines checked.`);
    if (problems) {
      console.error(`${problems} problem(s) found: do not release.`);
      return 1;
    }
    console.log("Ready to publish:");
    for (const { name, version } of archives) console.log(`  ${name}@${version}`);
    return 0;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

process.exit(await main());
