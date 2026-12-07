#!/usr/bin/env node
// Refuses to publish a tree that names private projects or internal details.
// Terms come from two private sources, never from this repository:
//   1. the names of the owner's private GitHub repositories, read with `gh`
//      at every run, so a new private project is covered without any edit;
//   2. a term file (WEAVE_PRIVATE_TERMS, default ~/.config/weave/private-terms.txt):
//      one term per line, '#' starts a comment, '!term' removes a term that is
//      safe to publish (a common word, this repository's own name).
// Matching is case-insensitive and whole-word. Exits 1 on any hit, 2 when a
// source is missing or unreachable: the check never passes on a partial list.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const fail = (message) => {
  console.error(message);
  process.exit(2);
};

const owner = process.env.WEAVE_PRIVATE_OWNER || "chouket-be";
const listPath =
  process.env.WEAVE_PRIVATE_TERMS ||
  join(homedir(), ".config", "weave", "private-terms.txt");

let fileLines;
try {
  fileLines = readFileSync(listPath, "utf8")
    .split("\n")
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean);
} catch {
  fail(`Private term list not found: ${listPath}`);
}

let repoNames;
try {
  repoNames = execFileSync(
    "gh",
    ["repo", "list", owner, "--visibility", "private", "--limit", "1000",
     "--json", "name", "--jq", ".[].name"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  )
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean);
} catch (error) {
  fail(`Cannot list the private repositories of ${owner} with gh: ${String(error.stderr || error.message).trim()}`);
}
if (repoNames.length === 0) fail(`gh listed no private repository for ${owner}.`);

const allowed = new Set(
  fileLines.filter((line) => line.startsWith("!")).map((line) => line.slice(1).toLowerCase()),
);
const terms = [
  ...new Set(
    [...repoNames, ...fileLines.filter((line) => !line.startsWith("!"))]
      .map((term) => term.toLowerCase())
      .filter((term) => !allowed.has(term)),
  ),
].sort((a, b) => b.length - a.length);
if (terms.length === 0) fail("The private term list is empty.");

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
const findTerms = (text) => [...text.matchAll(pattern)].map((match) => match[1]);
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
let hits = 0;
for (const file of files) {
  for (const term of findTerms(file)) {
    console.log(`${file}: file name: ${term}`);
    hits++;
  }
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (text.includes("\0")) continue; // binary
  text.split("\n").forEach((line, index) => {
    for (const term of findTerms(line)) {
      console.log(`${file}:${index + 1}: ${term}`);
      hits++;
    }
  });
}
console.log(`${repoNames.length} private repositories and ${fileLines.length} list lines checked.`);
if (hits) {
  console.error(`${hits} private reference(s) found.`);
  process.exit(1);
}
console.log(`No private reference in ${files.length} tracked files.`);
