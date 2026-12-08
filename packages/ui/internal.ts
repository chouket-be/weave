export type Tone = "neutral" | "success" | "warning" | "danger";

export function classes(base: string, extra?: string) {
  return extra ? base + " " + extra : base;
}

export type DocumentLink = {
  label: string;
  href: string;
  current?: boolean;
  /** Consecutive links with the same group are listed under its title. */
  group?: string;
};

export function groupLinks(links: readonly DocumentLink[]) {
  const groups: { group?: string; links: DocumentLink[] }[] = [];
  for (const link of links) {
    const last = groups.at(-1);
    if (last && last.group === link.group) last.links.push(link);
    else groups.push({ group: link.group, links: [link] });
  }
  return groups;
}

export type DocumentBrand = {
  name: string;
  mark?: string;
  /** Replaces `mark` in the dark theme. */
  markDark?: string;
  /** Makes the brand a link, usually to the home page of the site. */
  href?: string;
};
