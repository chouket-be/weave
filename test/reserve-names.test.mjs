// The name reservation helper prepares one 0.0.0 placeholder per published package, to publish by
// hand before npm can link the trusted publisher (RELEASING.md, DECISIONS D26).
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reserveNames } from "../scripts/reserve-names.mjs";
import { publishablePackages } from "../scripts/unpublished.mjs";

test("each published package gets a 0.0.0 placeholder without provenance", async () => {
  const destination = await mkdtemp(join(tmpdir(), "weave-reserve-test-"));
  try {
    await reserveNames(destination);
    const packages = await publishablePackages();
    assert.equal(packages.length, 4);
    const folders = await readdir(destination);
    assert.equal(folders.length, packages.length);

    for (const source of packages) {
      const folder = join(destination, source.name.replace("@chouket/", ""));
      const manifest = JSON.parse(await readFile(join(folder, "package.json"), "utf8"));
      assert.deepEqual(manifest, {
        name: source.name,
        version: "0.0.0",
        description: "Reserved for Weave. See https://weave.chouket.be/docs/",
        license: source.license,
        repository: source.repository,
        publishConfig: { access: "public" },
      });
      const files = (await readdir(folder)).sort();
      const licenseFile = source.license.match(/^SEE LICENSE IN (.+)$/)?.[1];
      assert.deepEqual(files, ["README.md", ...(licenseFile ? [licenseFile] : []), "package.json"].sort());
      const readme = (await readFile(join(folder, "README.md"), "utf8")).trim();
      assert.equal(readme.split("\n").length, 1);
      assert.match(readme, /https:\/\/weave\.chouket\.be\/docs\//);
    }
  } finally {
    await rm(destination, { recursive: true, force: true });
  }
});
