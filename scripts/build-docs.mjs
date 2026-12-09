import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";

const configFile = fileURLToPath(
  new URL("../apps/docs/vite.config.mjs", import.meta.url),
);
// The site root holds the redirects and robots.txt; the documentation lives in docs/.
const siteDir = fileURLToPath(new URL("../dist-site/", import.meta.url));
const outDir = join(siteDir, "docs");
// Page addresses already start with /docs/ (apps/docs/paths.ts).
const origin = "https://weave.chouket.be";

await rm(siteDir, { recursive: true, force: true });
await build({ configFile, mode: "production" });
const template = await readFile(join(outDir, "index.html"), "utf8");
const server = await createServer({
  configFile,
  mode: "production",
  server: { middlewareMode: true, ws: false, watch: null },
});

try {
  const { pages, renderPage } = await server.ssrLoadModule("/prerender.tsx");
  for (const { slug, title, href } of pages) {
    const output = join(
      siteDir,
      href.endsWith("/") ? `${href}index.html` : href,
    );
    const publicGuide = slug !== "404" && slug !== "search";
    const metadata = !publicGuide
      ? '<meta name="robots" content="noindex" />'
      : `<link rel="canonical" href="${origin}${href}" />`;
    const escapedTitle = title
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    const html = template
      .replace(
        "<title>Weave documentation</title>",
        () => `<title>${escapedTitle}</title>\n    ${metadata}`,
      )
      .replace(
        '<div id="documentation"></div>',
        () =>
          `<div id="documentation" data-page="${slug}">${renderPage(slug)}</div>`,
      );
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, html);
  }
  const urls = pages
    .filter(({ slug }) => slug !== "404" && slug !== "search")
    .map(({ href }) => `  <url><loc>${origin}${href}</loc></url>`);
  await writeFile(
    join(outDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );
} finally {
  await server.close();
}

// The theme script the HTML entries load before the first paint (`/docs/theme.js`); Vite leaves
// classic script sources alone, so the file is copied next to the built pages.
await cp(new URL("../apps/docs/theme.js", import.meta.url), join(outDir, "theme.js"));

// The Weave signatures shown and linked by the Weave UI guide.
await cp(
  new URL("../packages/brand/weave/", import.meta.url),
  join(outDir, "assets", "brand", "weave"),
  { recursive: true },
);

for (const name of ["instrument-sans.OFL", "newsreader.OFL"]) {
  await cp(
    new URL(`../packages/ui/fonts/${name}`, import.meta.url),
    join(outDir, "assets", name),
  );
}

// Site root: redirects to /docs/, robots.txt, and the documentation's 404 page
// for addresses outside /docs/ (its links are absolute, so it works there too).
await cp(new URL("../apps/docs/public-root/", import.meta.url), siteDir, {
  recursive: true,
});
await cp(join(outDir, "404.html"), join(siteDir, "404.html"));
