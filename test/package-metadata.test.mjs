// The five packages carry what npm and their users need: metadata, licenses and a README.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const packages = { tokens: "Apache-2.0", runtime: "Apache-2.0", ui: "Apache-2.0", brand: "SEE LICENSE IN TRADEMARKS.md", server: "Apache-2.0" };
// The server needs `node:sqlite` without an experimental warning.
const engines = { server: ">=26" };
const trademarked = ["ui", "brand"];

for (const [dir, license] of Object.entries(packages)) {
  const manifest = JSON.parse(read(`packages/${dir}/package.json`));

  test(`${manifest.name} is ready for a public release`, () => {
    assert.equal(manifest.private, undefined);
    assert.equal(manifest.license, license);
    assert.deepEqual(manifest.publishConfig, { access: "public", provenance: true });
    assert.deepEqual(manifest.repository, {
      type: "git",
      url: "git+https://github.com/chouket-be/weave.git",
      directory: `packages/${dir}`,
    });
    assert.match(manifest.homepage, /^https:\/\/weave\.chouket\.be\/docs\//);
    assert.equal(manifest.bugs?.url, "https://github.com/chouket-be/weave/issues");
    assert.equal(manifest.author, "Chouket");
    assert.ok(manifest.keywords?.length > 0, "keywords");
    assert.deepEqual(manifest.engines, { node: engines[dir] ?? ">=22" });
    assert.match(manifest.description, /^Alpha — /);
    for (const file of ["README.md", "NOTICE", "CHANGELOG.md"]) assert.ok(manifest.files.includes(file), file);
  });

  test(`${manifest.name} ships its README and license files`, () => {
    const readme = read(`packages/${dir}/README.md`);
    assert.match(readme, /alpha/i);
    assert.match(readme, /https:\/\/weave\.chouket\.be\/docs\//);
    assert.equal(read(`packages/${dir}/NOTICE`), read("NOTICE"));
    if (license === "Apache-2.0") {
      assert.ok(manifest.files.includes("LICENSE"));
      assert.equal(read(`packages/${dir}/LICENSE`), read("LICENSE"));
    }
    if (trademarked.includes(dir)) {
      assert.ok(manifest.files.includes("TRADEMARKS.md"));
      assert.equal(read(`packages/${dir}/TRADEMARKS.md`), read("TRADEMARKS.md"));
    }
  });
}

test("NOTICE covers the brand and font files copied into Weave UI", () => {
  assert.match(read("NOTICE"), /dist\/assets/);
  assert.ok(existsSync(join(root, "packages/ui/fonts/newsreader.OFL")));
});
