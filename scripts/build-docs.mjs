import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";

const configFile = fileURLToPath(
  new URL("../apps/docs/vite.config.mjs", import.meta.url),
);
const outDir = fileURLToPath(new URL("../dist-docs/", import.meta.url));
// Canonical links and the sitemap need the deployment address.
const origin = process.env.WEAVE_DOCS_URL?.replace(/\/$/, "");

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
      outDir,
      href.endsWith("/") ? `${href}index.html` : href,
    );
    const publicGuide = slug !== "404" && slug !== "search";
    const metadata = !publicGuide
      ? '<meta name="robots" content="noindex" />'
      : origin
        ? `<link rel="canonical" href="${origin}${href}" />`
        : "";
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
  if (origin) {
    const urls = pages
      .filter(({ slug }) => slug !== "404" && slug !== "search")
      .map(({ href }) => `  <url><loc>${origin}${href}</loc></url>`);
    await writeFile(
      join(outDir, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    );
  }
} finally {
  await server.close();
}

await cp(
  new URL("../docs/screenshots/", import.meta.url),
  join(outDir, "screenshots"),
  { recursive: true },
);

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
