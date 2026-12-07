// Studio, Site, packages and scripts stay in English (the fr/nl proof page lives in apps/docs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const roots = ["apps/studio", "apps/site", "packages", "scripts"];
const skip = /(^|[\\/])(node_modules|dist|fonts|masters)([\\/]|$)/;
// A French accented letter, or French typography (a space before a colon) at the end of a
// string or template part: "Label : " + value, `${file} : ${detail}`.
const french = /[àâçéèêëîïôûùœ]|\p{L} : ["'`] \+|\} : \$\{/u;

test("Studio, Site, packages and scripts contain no French text", () => {
  const hits = [];
  for (const base of roots) {
    for (const entry of readdirSync(join(root, base), { recursive: true })) {
      const file = join(base, String(entry));
      if (skip.test(file) || !/\.(tsx?|mjs|cjs|js|html|css)$/.test(file)) continue;
      readFileSync(join(root, file), "utf8").split(/\r?\n/).forEach((line, index) => {
        if (french.test(line)) hits.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
      });
    }
  }
  assert.deepEqual(hits, []);
});
