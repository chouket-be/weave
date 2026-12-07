import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const dist = (name) => readFile(new URL(`../packages/ui/dist/${name}`, import.meta.url), "utf8");

test("styles.css holds the components only: no token, font face or global base", async () => {
  const styles = await dist("styles.css");
  assert.doesNotMatch(styles, /@font-face/);
  assert.doesNotMatch(styles, /^\s*--ck-(?!ui-)[\w-]+\s*:/m, "a token is declared in styles.css");
  assert.doesNotMatch(styles, /^(:root|html|body|\*)[\s,{]/m, "a global base rule is in styles.css");
});

test("foundation.css still provides the tokens, the fonts and the base of body", async () => {
  const foundation = await dist("foundation.css");
  assert.match(foundation, /@font-face/);
  assert.match(foundation, /--ck-text\s*:/);
  assert.match(foundation, /^body\s*\{/m);
});

test("the .ck-ui surface sets no text size or line height: it inherits the body's", async () => {
  const rule = (await readFile(new URL("../packages/ui/foundation.css", import.meta.url), "utf8")).match(/^\.ck-ui \{[^}]*\}/m)[0];
  assert.doesNotMatch(rule, /font(-size)?\s*:\s*[^;]*\d|line-height/);
});
