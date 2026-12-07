// The documentation is served under https://weave.chouket.be/docs/. Every link
// written in the source as an absolute path ("/search/") goes through docsPath,
// which adds that folder. Keep docsBase equal to `base` in vite.config.mjs.
export const docsBase = "/docs/";

export function docsPath(href: string) {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith(docsBase)) {
    return href;
  }
  return docsBase + href.slice(1);
}
