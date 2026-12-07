// The approved master artworks must stay byte-exact.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const dir = new URL("../masters/", import.meta.url);

test("master artworks match SHA256SUMS.txt", async () => {
  const sums = (await readFile(new URL("SHA256SUMS.txt", dir), "utf8"))
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.match(/^([0-9a-f]{64})\s+(\S+)$/));
  assert.ok(sums.length >= 2 && sums.every(Boolean), "SHA256SUMS.txt lists the masters");
  for (const [, expected, name] of sums) {
    const bytes = await readFile(new URL(name, dir));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, name);
  }
});
