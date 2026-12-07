#!/usr/bin/env node
// Refuses to publish a tree that names private projects or internal details.
// The sources and the matching rules are described in scripts/private-terms.mjs.
// Exits 1 on any hit, 2 when a source is missing or unreachable.
import { execFileSync } from "node:child_process";
import { loadPrivateSources, PrivateSourceError, privateTermMatcher, scanFiles } from "./private-terms.mjs";

try {
  const sources = loadPrivateSources();
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
  const hits = await scanFiles(files, process.cwd(), privateTermMatcher(sources));
  for (const hit of hits) console.log(hit);
  console.log(`${sources.repoNames.length} private repositories and ${sources.fileLines.length} list lines checked.`);
  if (hits.length) {
    console.error(`${hits.length} private reference(s) found.`);
    process.exit(1);
  }
  console.log(`No private reference in ${files.length} tracked files.`);
} catch (error) {
  if (!(error instanceof PrivateSourceError)) throw error;
  console.error(error.message);
  process.exit(2);
}
