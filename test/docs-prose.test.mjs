// Documentation lists tokens, files and options instead of narrating them (issue #14).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const docs = new URL("../docs/", import.meta.url);
const guides = readdirSync(docs).filter((name) => name.endsWith(".md"));

// Paragraphs and list items, without code blocks and tables.
function blocks(markdown) {
  return markdown
    .replace(/^```[\s\S]*?^```\s*$/gm, "")
    .split(/\n\s*\n/)
    .filter((block) => !/^\s*\|/.test(block))
    .flatMap((block) => block.split(/\n(?=\s*(?:[-*]|\d+\.)\s)/));
}

test("no documentation paragraph holds more than four inline code spans", () => {
  const crowded = guides.flatMap((name) =>
    blocks(readFileSync(new URL(name, docs), "utf8"))
      .filter((block) => (block.match(/`[^`\n]+`/g) ?? []).length > 4)
      .map((block) => `${name}: ${block.slice(0, 80)}`),
  );
  assert.deepEqual(crowded, []);
});

test("the Tokens guide starts with use in an application", () => {
  const [, first] = readFileSync(new URL("tokens.md", docs), "utf8").split(/\n\s*\n/);
  assert.match(first, /application/);
  assert.doesNotMatch(first, /source\.json|build:tokens|commit/);
});
