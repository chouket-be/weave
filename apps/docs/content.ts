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

export const guides = [
  { slug: "index", label: "Home", source: home },
  {
    slug: "first-code-project",
    label: "Code a first project",
    description:
      "Start a project, change its TypeScript and check the result in Studio and Site.",
    source: firstProject,
  },
  {
    slug: "api-reference",
    label: "API reference",
    description:
      "Find components, functions, types and contracts by name or by import.",
    source: reference,
  },
  {
    slug: "contact-page-tutorial",
    label: "Contact page tutorial",
    description:
      "Compose a page in Studio, test the form's interactions and publish the result with Site.",
    source: contact,
  },
  {
    slug: "create-a-weave-component",
    label: "Create a Weave component",
    description: "Add a TypeScript field and action to a project.",
    source: component,
  },
  {
    slug: "weave-ui",
    label: "Weave UI guide",
    description:
      "Find the Studio journeys, reusable blocks and React entry points.",
    source: ui,
  },
  {
    slug: "brand",
    label: "Brand",
    description: "Colors, typefaces, logos and motion of the Chouket identity.",
    source: brand,
  },
  {
    slug: "component-patterns",
    label: "Component patterns",
    description: "CSS classes and feedback for the shared primitives.",
    source: components,
  },
  {
    slug: "tokens",
    label: "Tokens",
    description: "Semantic roles, typography and motion tokens.",
    source: tokens,
  },
  {
    slug: "accessibility",
    label: "Accessibility",
    description: "Contrast, focus, motion and screen-reader checks.",
    source: accessibility,
  },
  {
    slug: "migration",
    label: "Adopt Weave UI",
    description: "Install or update the Weave UI packages in an existing project.",
    source: migration,
  },
].map(({ slug, label, description, source }) => {
  const [heading, ...lines] = source.trim().split(/\r?\n/);
  const markdown = lines.join("\n").trimStart();
  const prose = markdown.replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}\s*$/gm, "");
  return {
    slug,
    label,
    description,
    href: docsPath(slug === "index" ? "/" : `/${slug}/`),
    title: heading.replace(/^# /, ""),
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
    return docsPath(href.replace("../packages/brand/weave/", "/assets/brand/weave/"));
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
