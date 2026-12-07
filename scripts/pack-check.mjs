// Checks the four packages as npm would publish them, then uses them like an outside developer:
// build, pack, lint each archive, refuse unexpected files, compare the brand masters and run a
// fresh React + Vite application against the archives in Chromium.
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
export const workspaces = ["@chouket/weave-tokens", "@chouket/weave", "@chouket/weave-ui", "@chouket/weave-brand"];
const untyped = new Set(["@chouket/weave-brand"]);
// Exports that are not code: attw has no types to check there.
const assetEntry = /\.(css|svg)$|^\.\/package\.json$/;

const exec = (command, args, options = {}) =>
  run(command, args, { cwd: root, maxBuffer: 64 * 1024 * 1024, shell: process.platform === "win32", ...options });

async function step(title, action) {
  process.stdout.write(`• ${title}\n`);
  await action();
}

/** Files that must never reach an archive, whatever `files` says. */
export function forbiddenFile(path) {
  return (
    /(^|\/)test(s)?\//.test(path) ||
    /\.test\.[cm]?[jt]sx?$/.test(path) ||
    /\.tsx$/.test(path) ||
    (/\.[cm]?ts$/.test(path) && !/\.d\.[cm]?ts$/.test(path)) ||
    /(^|\/)\.env/.test(path) ||
    /(^|\/)(screenshots?|captures?)\//i.test(path) ||
    /\.map$/.test(path) ||
    /(^|\/)(node_modules|\.git)\//.test(path)
  );
}

/** Builds and packs the four packages; returns `{ name, version, file, files }` for each archive. */
export async function packPackages(destination) {
  await mkdir(destination, { recursive: true });
  await exec(npm, ["run", "build:packages"]);
  const { stdout } = await exec(npm, [
    "pack",
    "--json",
    "--pack-destination",
    destination,
    ...workspaces.flatMap((name) => ["-w", name]),
  ]);
  return JSON.parse(stdout).map(({ name, version, filename, files }) => ({
    name,
    version,
    file: join(destination, filename),
    files: files.map(({ path }) => path),
  }));
}

export async function extract(archive, into) {
  await mkdir(into, { recursive: true });
  await exec("tar", ["-xzf", archive, "-C", into]);
  return join(into, "package");
}

async function lint(archive) {
  await exec(npx, ["publint", "run", archive.file, "--strict"]).catch((error) => {
    throw Error(`publint rejected ${archive.name}:\n${error.stdout.split("Linting...").pop().trim()}`);
  });
  if (untyped.has(archive.name)) return;
  const { exports } = JSON.parse(await readFile(join(archive.dir, "package.json"), "utf8"));
  const skipped = Object.keys(exports).filter((key) => assetEntry.test(key));
  try {
    await exec(npx, [
      "attw",
      archive.file,
      "--profile",
      "esm-only",
      "--format",
      "ascii",
      ...(skipped.length ? ["--exclude-entrypoints", ...skipped] : []),
    ]);
  } catch (error) {
    throw Error(`attw rejected ${archive.name}:\n${error.stdout}`);
  }
}

async function checkMasters(archive) {
  const sums = await readFile(join(root, "packages/brand/masters/SHA256SUMS.txt"), "utf8");
  for (const line of sums.split(/\r?\n/).filter(Boolean)) {
    const [hash, name] = line.trim().split(/\s+\*?/);
    const bytes = await readFile(join(archive.dir, "masters", name));
    const actual = createHash("sha256").update(bytes).digest("hex");
    if (actual !== hash) throw Error(`masters/${name} changed in the archive (${actual})`);
  }
}

async function smoke(archives, work) {
  const app = join(work, "smoke-app");
  await cp(join(root, "scripts/smoke"), app, { recursive: true });
  const rootManifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const pinned = (name) => rootManifest.dependencies?.[name] ?? rootManifest.devDependencies[name];
  await writeFile(
    join(app, "package.json"),
    JSON.stringify(
      {
        name: "weave-smoke-app",
        private: true,
        type: "module",
        dependencies: {
          ...Object.fromEntries(archives.map(({ name, file }) => [name, "file:" + file])),
          react: pinned("react"),
          "react-dom": pinned("react-dom"),
        },
        devDependencies: Object.fromEntries(
          ["vite", "typescript", "@types/react", "@types/react-dom"].map((name) => [name, pinned(name)]),
        ),
      },
      null,
      2,
    ),
  );
  await exec(npm, ["install", "--no-audit", "--no-fund", "--loglevel", "error"], { cwd: app });
  await exec(process.execPath, [join(app, "node_modules/typescript/bin/tsc"), "-p", "."], { cwd: app }).catch((error) => {
    throw Error(`tsc --noEmit failed in the smoke application:\n${error.stdout}${error.stderr}`);
  });
  await exec(process.execPath, [join(app, "node_modules/vite/bin/vite.js"), "build", "--logLevel", "error"], { cwd: app });

  const port = 4300 + Math.floor(Math.random() * 500);
  const preview = spawn(
    process.execPath,
    [join(app, "node_modules/vite/bin/vite.js"), "preview", "--port", String(port), "--strictPort"],
    { cwd: app, stdio: "pipe" },
  );
  try {
    const url = `http://localhost:${port}/`;
    for (let attempt = 0; ; attempt++) {
      try {
        if ((await fetch(url)).ok) break;
      } catch {}
      if (attempt > 100) throw Error("vite preview did not start");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await checkInBrowser(url);
  } finally {
    preview.kill();
  }
}

async function checkInBrowser(url) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    const fonts = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => /\.woff2$/.test(response.url()) && fonts.push(response.status()));
    await page.goto(url);
    try {
      await page.getByRole("button", { name: "Save" }).waitFor({ timeout: 10000 });
      await page.getByRole("button", { name: "Send message" }).waitFor({ timeout: 5000 });
      await page.getByRole("heading", { name: "Hello from Weave" }).waitFor({ timeout: 5000 });
      await page.getByText("More detail").click();
      await page.getByText("Optional detail.").waitFor({ timeout: 5000 });
    } catch (error) {
      const text = await page.locator("body").innerText();
      throw Error(`${error.message.split("\n")[0]}\npage text: ${text.slice(0, 400)}\nerrors: ${errors.join("\n")}`);
    }
    await page.evaluate(() => document.fonts.ready);
    const font = await page.evaluate(() => document.fonts.check('16px "Instrument Sans"'));
    const loaded = await page.evaluate(() =>
      [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family),
    );
    const logo = await page.locator("img[alt=Chouket]").evaluate((image) => image.naturalWidth);
    if (!font || !loaded.some((family) => family.includes("Instrument Sans"))) {
      throw Error(`Instrument Sans is not loaded (${loaded.join(", ") || "no font"})`);
    }
    if (!fonts.includes(200) || fonts.some((status) => status !== 200)) throw Error(`font requests: ${fonts}`);
    if (!logo) throw Error("the brand logo did not load");
    if (errors.length) throw Error(`console errors:\n${errors.join("\n")}`);
  } finally {
    await browser.close();
  }
}

async function main() {
  const work = await mkdtemp(join(tmpdir(), "weave-pack-check-"));
  try {
    let archives;
    await step("build and pack the four packages", async () => {
      archives = await packPackages(join(work, "archives"));
    });
    for (const archive of archives) {
      archive.dir = await extract(archive.file, join(work, "extracted", archive.name.replace("/", "-")));
      await step(`${archive.name}@${archive.version}: ${archive.files.length} files`, async () => {
        const forbidden = archive.files.filter(forbiddenFile);
        if (forbidden.length) throw Error(`forbidden files in ${archive.name}: ${forbidden.join(", ")}`);
        await lint(archive);
        if (archive.name === "@chouket/weave-brand") await checkMasters(archive);
      });
    }
    await step("smoke test: a fresh React + Vite application installs and renders the archives", () =>
      smoke(archives, work),
    );
    console.log("pack:check passed");
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main().catch((error) => {
    console.error(`pack:check failed: ${error.message}`);
    process.exit(1);
  });
}
