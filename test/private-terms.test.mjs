// The private-reference scan works on any list of files under any root (fictitious terms only).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { privateTermMatcher, scanFiles } from "../scripts/private-terms.mjs";

test("the matcher finds whole words, case-insensitively, and honours allowed terms", () => {
  const find = privateTermMatcher({ repoNames: ["acme-portal"], fileLines: ["Zorblax", "!acme-portal", "cat"] });
  assert.deepEqual(find("Uses ZORBLAX and Acme-Portal"), ["ZORBLAX"]);
  assert.deepEqual(find("category CAT_ID cat"), ["cat"]);
});

test("the scan reports file names and contents relative to the given root", async () => {
  const root = await mkdtemp(join(tmpdir(), "weave-terms-"));
  try {
    await mkdir(join(root, "dist"));
    await writeFile(join(root, "README.md"), "Line one\nBuilt for Zorblax.\n");
    await writeFile(join(root, "dist", "zorblax.js"), "export {};\n");
    await writeFile(join(root, "dist", "image.bin"), Buffer.from([0, 1, 2]));
    const find = privateTermMatcher({ repoNames: [], fileLines: ["zorblax"] });
    const hits = await scanFiles(["README.md", "dist/zorblax.js", "dist/image.bin"], root, find);
    assert.deepEqual(hits, ["README.md:2: Zorblax", "dist/zorblax.js: file name: zorblax"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
