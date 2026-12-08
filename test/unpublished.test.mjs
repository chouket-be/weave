// The release workflow publishes only when a package version of the repository is not on npm yet.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pendingChangesets, publishablePackages, unpublishedPackages } from "../scripts/unpublished.mjs";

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

test("release notes waiting in .changeset are found, the README is not one", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "weave-changesets-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "README.md"), "# Changesets\n");
  await writeFile(join(dir, "config.json"), "{}\n");
  assert.deepEqual(await pendingChangesets(dir), []);
  await writeFile(join(dir, "new-server.md"), "---\n\"@chouket/weave-server\": minor\n---\n\nA note.\n");
  assert.deepEqual(await pendingChangesets(dir), ["new-server.md"]);
});

test("the release script does not publish while release notes are waiting", async (t) => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { fileURLToPath } = await import("node:url");
  const script = fileURLToPath(new URL("../scripts/unpublished.mjs", import.meta.url));
  const dir = await mkdtemp(join(tmpdir(), "weave-output-"));
  try {
    const output = join(dir, "output");
    await writeFile(output, "");
    // The repository holds notes for 0.5.0 until "Version packages" is merged: no registry call is made.
    if ((await pendingChangesets()).length === 0) return t.skip("no release note is waiting in this checkout");
    const { stdout } = await promisify(execFile)(process.execPath, [script], { env: { ...process.env, GITHUB_OUTPUT: output } });
    assert.match(stdout, /"Version packages" pull request comes first/);
    const { readFile } = await import("node:fs/promises");
    assert.equal(await readFile(output, "utf8"), "publish=false\n");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
