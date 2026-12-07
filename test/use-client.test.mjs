import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (name) => readFile(new URL(`../packages/ui/${name}`, import.meta.url), "utf8");
const hooks = /\buse(State|Effect|LayoutEffect|Ref|Id|Context|Reducer|Memo|Callback|Disclosure)\b|\bdocument\.|\bwindow\.|localStorage/;

test("the interactive module of Weave UI is marked 'use client'", async () => {
  assert.match(await read("interactive.tsx"), /^["']use client["'];/);
});

test("the static module of Weave UI has no directive and no hook, so a server component can import it", async () => {
  const source = await read("static.tsx");
  assert.doesNotMatch(source, /^["']use client["']/m);
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, hooks);
});

test("the host link module is marked 'use client' and every Weave link goes through it", async () => {
  assert.match(await read("link-context.tsx"), /^["']use client["'];/);
  // The only plain anchor is the fallback of `Link` when it has no href.
  const anchors = (await read("static.tsx")).match(/<a[\s>]/g) ?? [];
  assert.equal(anchors.length, 1, "static.tsx renders a plain <a>: use HostLink");
});

test("the static module does not import the interactive one", async () => {
  assert.doesNotMatch(await read("static.tsx"), /interactive/);
});
