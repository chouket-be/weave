import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the Chouket signatures are self-contained SVGs exported by the package", async () => {
  for (const name of ["chouket", "chouket-mark"]) {
    const url = new URL(import.meta.resolve(`@chouket/weave-brand/vector/${name}.svg`));
    const svg = await readFile(url, "utf8");

    assert.match(svg, /<svg [^>]+viewBox=/);
    assert.match(svg, /<title[^>]*>Chouket<\/title>/);
    assert.doesNotMatch(svg, /<(text|image|use)\b/);
  }
});
