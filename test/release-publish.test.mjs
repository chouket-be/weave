import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dependencyOrder, waitForRegistry } from "../scripts/release-publish.mjs";
import { publishablePackages } from "../scripts/unpublished.mjs";

test("a package is published after the packages it depends on", () => {
  const ui = { name: "ui", dependencies: { brand: "1", engine: "1", react: "19" } };
  const brand = { name: "brand" };
  const engine = { name: "engine", dependencies: { tokens: "1" } };
  const tokens = { name: "tokens" };
  const order = dependencyOrder([ui, brand, engine, tokens]).map(({ name }) => name);
  for (const [before, after] of [["brand", "ui"], ["engine", "ui"], ["tokens", "engine"]]) {
    assert.ok(order.indexOf(before) < order.indexOf(after), `${before} before ${after}: ${order}`);
  }
});

test("the real packages come out with Weave UI, then the server, last", async () => {
  const manifests = await Promise.all(
    (await publishablePackages()).map(async ({ dir }) => JSON.parse(await readFile(`${dir}/package.json`, "utf8"))),
  );
  const order = dependencyOrder(manifests).map(({ name }) => name);
  assert.deepEqual(order.slice(-2), ["@chouket/weave-ui", "@chouket/weave-server"]);
});

test("the release workflow publishes in order and installs from the registry afterwards", async () => {
  const workflow = await readFile(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
  assert.match(workflow, /publish-script: node scripts\/release-publish\.mjs/);
  assert.match(workflow, /run: node scripts\/verify-registry\.mjs/);
});

test("the registry wait outlasts a slow propagation and still fails when the version never appears", async () => {
  let calls = 0;
  await waitForRegistry("a@1", async () => ++calls === 4, { attempts: 5, delay: 1 });
  assert.equal(calls, 4);
  await assert.rejects(waitForRegistry("a@1", async () => false, { attempts: 3, delay: 1 }), /still not on the registry/);
});
