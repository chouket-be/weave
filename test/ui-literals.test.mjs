// Weave UI must not hardcode visible text: apps supply every label (en, fr, nl...).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.env.UI_DIR ?? fileURLToPath(new URL("../packages/ui/", import.meta.url));
const files = readdirSync(dir, { recursive: true })
  .filter((f) => String(f).endsWith(".tsx"))
  .map((f) => join(dir, String(f)));

const jsxText = /(?<![=\-])>\s*([\p{L}][^<>{}]*?)\s*</gu;
const literalProp = /\b(aria-label|aria-description|title|placeholder|alt|label)="([^"]+)"/g;

test("Weave UI renders no literal visible text", () => {
  const found = [];
  for (const file of files) {
    const source = readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    for (const [, text] of source.matchAll(jsxText)) found.push(`${file}: >${text}<`);
    for (const [, prop, text] of source.matchAll(literalProp)) found.push(`${file}: ${prop}="${text}"`);
  }
  assert.deepEqual(found, []);
});
