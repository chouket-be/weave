// The parts every page under /docs/ shares: the Weave header, its tools and the grouped navigation.
import {
  Button,
  Input,
  StatusPill,
  ThemeSelect,
} from "@chouket/weave-ui/components";
import { DocumentationSearch } from "@chouket/weave-ui/documentation";
import mark from "@chouket/weave-brand/weave/weave-mark.svg?inline";
import markDark from "@chouket/weave-brand/weave/weave-mark-dark.svg?inline";
import { guides } from "./content";
import { docsPath } from "./paths";
import { version } from "../../packages/ui/package.json";

export const siteBrand = { name: "Weave", mark, markDark, href: docsPath("/") };

export const siteStatus = (
  <>
    {`Version ${version}`} <StatusPill tone="warning">Alpha</StatusPill>
  </>
);

/** Pages built outside the Markdown guides, listed with the design system. Each label is the page's H1. */
export const designPages = [
  { href: docsPath("/components/ui.html"), label: "Component guide" },
  { href: docsPath("/components/index.html"), label: "Showroom" },
  {
    href: docsPath("/components/ui-locales.html"),
    label: "Components in other languages",
  },
  { href: docsPath("/components/ui-data-blocks.html"), label: "List and entry blocks" },
].map((page) => ({ ...page, group: "Design system" }));

/** The navigation of the documentation, with the link of `current` (an address) marked. */
export function siteLinks(current: string) {
  const links = guides.map(({ href, label, group }) => ({ href, label, group }));
  const lastDesign = links.findLastIndex(({ group }) => group === "Design system");
  links.splice(lastDesign + 1, 0, ...designPages);
  return links.map((link) => ({ ...link, current: link.href === current }));
}

export function SiteTools({ query = "" }: { query?: string }) {
  return (
    <div className="weave-documentation-tools">
      <DocumentationSearch action={docsPath("/search/")}>
        <Input
          key={query}
          defaultValue={query}
          type="search"
          name="q"
          aria-label="Search the guides"
          placeholder="Word or phrase"
          required
        />
        <Button type="submit">Search</Button>
      </DocumentationSearch>
      <ThemeSelect />
    </div>
  );
}
