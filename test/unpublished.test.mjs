// The release workflow publishes only when a package version of the repository is not on npm yet.
import test from "node:test";
import assert from "node:assert/strict";
import { publishablePackages, unpublishedPackages } from "../scripts/unpublished.mjs";

test("the five public packages are publishable, the monorepo root is not", async () => {
  const names = (await publishablePackages()).map(({ name }) => name).sort();
  assert.deepEqual(names, ["@chouket/weave", "@chouket/weave-brand", "@chouket/weave-server", "@chouket/weave-tokens", "@chouket/weave-ui"]);
});

test("a version missing from the registry is reported, an existing one is not", async () => {
  const packages = [
    { name: "@chouket/weave", version: "0.1.0" },
    { name: "@chouket/weave-ui", version: "0.1.0" },
  ];
  const onRegistry = new Set(["@chouket/weave@0.1.0"]);
  const missing = await unpublishedPackages(packages, async (spec) => onRegistry.has(spec));
  assert.deepEqual(missing, ["@chouket/weave-ui@0.1.0"]);
});

test("a registry error other than not found stops the release", async () => {
  await assert.rejects(
    unpublishedPackages([{ name: "@chouket/weave", version: "0.1.0" }], async () => {
      throw Error("registry unreachable");
    }),
    /registry unreachable/,
  );
});

test("the 0.0.0 name reservation is never published by the workflow", async () => {
  const missing = await unpublishedPackages([{ name: "@chouket/weave", version: "0.0.0" }], async () => false);
  assert.deepEqual(missing, []);
});
