import { renderToString } from "react-dom/server";
import { Documentation } from "./Documentation";
import { guides } from "./content";
import { docsPath } from "./paths";

// The browser tab names the page, then the site; the home page is named after the site alone.
const site = "Weave documentation";

export const pages = [
  ...guides.map(({ slug, title, href }) => ({ slug, title, href })),
  { slug: "search", title: "Search results", href: docsPath("/search/") },
  { slug: "404", title: "Page not found", href: docsPath("/404.html") },
].map((page) => ({
  ...page,
  title: page.slug === "index" ? site : `${page.title} · ${site}`,
}));

export function renderPage(slug: string) {
  return renderToString(<Documentation page={slug} />);
}
