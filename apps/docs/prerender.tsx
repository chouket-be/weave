import { renderToString } from "react-dom/server";
import { Documentation } from "./Documentation";
import { guides } from "./content";

export const pages = [
  ...guides.map(({ slug, title, href }) => ({ slug, title, href })),
  { slug: "search", title: "Search", href: "/search/" },
  { slug: "404", title: "Page not found", href: "/404.html" },
];

export function renderPage(slug: string) {
  return renderToString(<Documentation page={slug} />);
}
