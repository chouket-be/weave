// The API reference is part of the English documentation: every kind label is English.
import test from "node:test";
import assert from "node:assert/strict";
import { readApiReference } from "../scripts/docs-api.mjs";

test("API reference kinds are English labels", async () => {
  const kinds = new Set(
    (await readApiReference()).flatMap(({ entries }) => entries.map(({ kind }) => kind)),
  );
  assert.deepEqual([...kinds].filter((kind) => !["Component", "Function", "Type", "Value"].includes(kind)), []);
  assert.ok(kinds.has("Component") && kinds.has("Function"));
});
