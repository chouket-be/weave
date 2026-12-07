// Private-reference scan shared by `check:public` (tracked files) and `release:preflight` (archives).
// Terms come from two private sources, never from this repository:
//   1. the names of the owner's private GitHub repositories, read with `gh`
//      at every run, so a new private project is covered without any edit;
//   2. a term file (WEAVE_PRIVATE_TERMS, default ~/.config/weave/private-terms.txt):
//      one term per line, '#' starts a comment, '!term' removes a term that is
//      safe to publish (a common word, this repository's own name).
// Matching is case-insensitive and whole-word. A missing or unreachable source
// throws a PrivateSourceError: the check never passes on a partial list.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export class PrivateSourceError extends Error {}

/** Reads both private sources. */
export function loadPrivateSources() {
  const owner = process.env.WEAVE_PRIVATE_OWNER || "chouket-be";
  const listPath = process.env.WEAVE_PRIVATE_TERMS || join(homedir(), ".config", "weave", "private-terms.txt");

  let fileLines;
  try {
    fileLines = readFileSync(listPath, "utf8")
      .split("\n")
      .map((line) => line.replace(/#.*/, "").trim())
      .filter(Boolean);
  } catch {
    throw new PrivateSourceError(`Private term list not found: ${listPath}`);
  }

  let repoNames;
  try {
    repoNames = execFileSync(
      "gh",
      ["repo", "list", owner, "--visibility", "private", "--limit", "1000", "--json", "name", "--jq", ".[].name"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    )
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean);
  } catch (error) {
    throw new PrivateSourceError(
      `Cannot list the private repositories of ${owner} with gh: ${String(error.stderr || error.message).trim()}`,
    );
  }
  if (repoNames.length === 0) throw new PrivateSourceError(`gh listed no private repository for ${owner}.`);
  return { repoNames, fileLines };
}

/** Returns a function that lists the private terms found in a text. */
export function privateTermMatcher({ repoNames, fileLines }) {
  const allowed = new Set(fileLines.filter((line) => line.startsWith("!")).map((line) => line.slice(1).toLowerCase()));
  const terms = [
    ...new Set(
      [...repoNames, ...fileLines.filter((line) => !line.startsWith("!"))]
        .map((term) => term.toLowerCase())
        .filter((term) => !allowed.has(term)),
    ),
  ].sort((a, b) => b.length - a.length);
  if (terms.length === 0) throw new PrivateSourceError("The private term list is empty.");

  const escape = (term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Whole-word on each edge that is a letter or digit: a term such as "cat" does
  // not match "category", and a term ending in "_" still matches "CAT_ID".
  const wordEdge = /[\p{L}\p{N}]/u;
  const alternatives = terms.map(
    (term) =>
      (wordEdge.test(term[0]) ? "(?<![\\p{L}\\p{N}_])" : "") +
      escape(term) +
      (wordEdge.test(term.at(-1)) ? "(?![\\p{L}\\p{N}_])" : ""),
  );
  const pattern = new RegExp("(" + alternatives.join("|") + ")", "giu");
  return (text) => [...text.matchAll(pattern)].map((match) => match[1]);
}

/** Scans file names and text contents; `files` are paths relative to `root`. Returns one line per hit. */
export async function scanFiles(files, root, findTerms) {
  const hits = [];
  for (const file of files) {
    for (const term of findTerms(file)) hits.push(`${file}: file name: ${term}`);
    let text;
    try {
      text = await readFile(join(root, file), "utf8");
    } catch {
      continue;
    }
    if (text.includes("\0")) continue; // binary
    text.split("\n").forEach((line, index) => {
      for (const term of findTerms(line)) hits.push(`${file}:${index + 1}: ${term}`);
    });
  }
  return hits;
}
