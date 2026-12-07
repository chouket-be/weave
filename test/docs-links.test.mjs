import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

// The documentation is served under https://weave.chouket.be/docs/: no page may
// link outside that folder, and the canonical addresses must point into it.
const root = fileURLToPath(new URL("..", import.meta.url));
const site = join(root, "dist-site");
const origin = "https://weave.chouket.be";
const docs = `${origin}/docs/`;

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

function servedUrl(file) {
  return `${origin}/${relative(site, file).split(sep).join("/")}`;
}

function outsideDocs(value, base) {
  if (/^(#|data:|mailto:|javascript:)/.test(value) || value === "") return false;
  const url = new URL(value, base);
  if (url.origin !== origin) return false;
  return !url.pathname.startsWith("/docs/");
}

let all;
before(() => {
  // Node itself rather than npm, which is npm.cmd on Windows and cannot be spawned without a shell.
  execFileSync(process.execPath, [join(root, "scripts", "build-docs.mjs")], { cwd: root, stdio: "ignore" });
});

before(async () => {
  all = await files(site);
});

test("internal links of every page stay under /docs/", async () => {
  const leaks = [];
  for (const file of all.filter((name) => /\.(html|css)$/.test(name))) {
    const text = await readFile(file, "utf8");
    const pattern = file.endsWith(".css")
      ? /url\(\s*["']?([^"')]+)["']?\s*\)/g
      : /\s(?:href|src|action)="([^"]*)"/g;
    for (const [, value] of text.matchAll(pattern)) {
      if (outsideDocs(value, servedUrl(file))) leaks.push(`${relative(site, file)} → ${value}`);
    }
  }
  assert.ok(all.some((file) => file === join(site, "docs", "index.html")), "docs/index.html is built");
  assert.deepEqual(leaks, []);
});

test("canonical links and the sitemap point into the documentation", async () => {
  const canonicals = [];
  for (const file of all.filter((name) => name.endsWith(".html"))) {
    const text = await readFile(file, "utf8");
    for (const [, href] of text.matchAll(/<link rel="canonical" href="([^"]*)"/g)) canonicals.push(href);
  }
  assert.ok(canonicals.length > 0, "pages carry a canonical link");
  assert.deepEqual(canonicals.filter((href) => !href.startsWith(docs)), []);

  const sitemap = await readFile(join(site, "docs", "sitemap.xml"), "utf8");
  const locations = Array.from(sitemap.matchAll(/<loc>([^<]*)<\/loc>/g), ([, loc]) => loc);
  assert.ok(locations.length > 0, "the sitemap lists pages");
  assert.deepEqual(locations.filter((loc) => !loc.startsWith(docs)), []);
});

test("the site root redirects to the documentation", async () => {
  const redirects = (await readFile(join(site, "_redirects"), "utf8")).trim().split(/\r?\n/);
  assert.deepEqual(redirects, ["/ /docs/ 302", "/docs /docs/ 301"]);
  const robots = await readFile(join(site, "robots.txt"), "utf8");
  assert.match(robots, /^Sitemap: https:\/\/weave\.chouket\.be\/docs\/sitemap\.xml$/m);
  assert.equal(
    await readFile(join(site, "404.html"), "utf8"),
    await readFile(join(site, "docs", "404.html"), "utf8"),
  );
});

test("every guide shows the published version and the Alpha label", async () => {
  const { version } = JSON.parse(
    await readFile(join(root, "packages", "ui", "package.json"), "utf8"),
  );
  const guides = all.filter(
    (file) => file.endsWith(`${sep}index.html`) && !file.includes(`${sep}components${sep}`),
  );
  assert.ok(guides.length > 1);
  for (const file of guides) {
    const text = await readFile(file, "utf8");
    assert.ok(text.includes(`Version ${version}`), `${relative(site, file)} shows the version`);
    assert.ok(text.includes(">Alpha<"), `${relative(site, file)} shows Alpha`);
  }
});
