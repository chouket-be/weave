// The colours written in the Brand guide are the ones its swatches show, from the tokens (issue #15).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { palette } from "../packages/tokens/dist/tokens.js";

test("the Brand colour table matches the token palette", () => {
  const brand = readFileSync(new URL("../docs/brand.md", import.meta.url), "utf8");
  const rows = Object.fromEntries(
    [...brand.matchAll(/^\| (\w+) \| `(#[0-9A-F]{6})` \|/gm)].map(([, name, value]) => [name, value]),
  );
  assert.deepEqual(rows, {
    Paper: palette.paper,
    Graphite: palette.graphite,
    Petrol: palette.petrol,
    Copper: palette["copper-line"],
  });
});
