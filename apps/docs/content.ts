import home from "../../docs/index.md?raw";
import firstProject from "../../docs/first-code-project.md?raw";
import reference from "../../docs/api-reference.md?raw";
import contact from "../../docs/contact-page-tutorial.md?raw";
import component from "../../docs/create-a-weave-component.md?raw";
import ui from "../../docs/weave-ui.md?raw";
import brand from "../../docs/brand.md?raw";
import components from "../../docs/component-patterns.md?raw";
import tokens from "../../docs/tokens.md?raw";
import accessibility from "../../docs/accessibility.md?raw";
import migration from "../../docs/migration.md?raw";
import { docsPath } from "./paths";

// The sidebar lists the guides in this order, under their group. Each link is named after its guide's H1.
export const guides = [
  {
    slug: "index",
    group: "Start",
    description:
      "Build pages and applications with Weave, look up its API and apply its design system.",
    source: home,
  },
  {
    slug: "first-code-project",
    group: "Start",
    description:
      "Start a project, change its TypeScript and check the result in Studio and Site.",
    source: firstProject,
  },
  {
    slug: "contact-page-tutorial",
    group: "Start",
    description:
      "Compose a page in Studio, test the form's interactions and publish the result with Site.",
    source: contact,
  },
  {
    slug: "create-a-weave-component",
    group: "Start",
    description: "Add a TypeScript field and action to a project.",
    source: component,
  },
  {
    slug: "api-reference",
    group: "Reference",
    description:
      "Find components, functions, types and contracts by name or by import.",
    source: reference,
  },
  {
    slug: "weave-ui",
    group: "Reference",
    description:
      "Find the Studio journeys, reusable blocks and React entry points.",
    source: ui,
  },
  {
    slug: "component-patterns",
    group: "Reference",
    description: "CSS classes and feedback for the shared primitives.",
    source: components,
  },
  {
    slug: "brand",
    group: "Design system",
    description: "Colors, typefaces, logos and motion of the Chouket identity.",
    source: brand,
  },
  {
    slug: "tokens",
    group: "Design system",
    description: "Semantic roles, typography and motion tokens.",
    source: tokens,
  },
  {
    slug: "accessibility",
    group: "Design system",
    description: "Contrast, focus, motion and screen-reader checks.",
    source: accessibility,
  },
  {
    slug: "migration",
    group: "Upgrade",
    description:
      "Install or update the Weave UI packages in an existing project.",
    source: migration,
  },
].map(({ slug, group, description, source }) => {
  const [heading, ...lines] = source.trim().split(/\r?\n/);
  const markdown = lines.join("\n").trimStart();
  const prose = markdown.replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}\s*$/gm, "");
  const title = heading.replace(/^# /, "");
  return {
    slug,
    group,
    label: title,
    description,
    href: docsPath(slug === "index" ? "/" : `/${slug}/`),
    title,
    markdown,
    sections: Array.from(prose.matchAll(/^## (.+)$/gm), ([, label]) => ({
      id: headingId(label),
      label,
    })),
  };
});

export function resolveDocumentationHref(href: string) {
  if (href.startsWith("screenshots/")) return docsPath(`/${href}`);
  if (href.startsWith("../packages/brand/weave/")) {
    return docsPath(
      href.replace("../packages/brand/weave/", "/assets/brand/weave/"),
    );
  }
  if (href.startsWith("/")) return docsPath(href);
  const [path, fragment] = href.split("#", 2);
  const guide = guides.find(({ slug }) => `${slug}.md` === path);
  return guide ? guide.href + (fragment ? `#${fragment}` : "") : href;
}

export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-");
}
