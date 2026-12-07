import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Card,
  CodeBlock,
  ContentList,
  Disclosure,
  DocumentLayout,
  Link,
  PageHead,
  Section,
  Stack,
  Status,
  Text,
} from "@chouket/weave-ui/components";
import {
  DocumentationArticle,
  DocumentationImage,
  DocumentationSwatches,
  DocumentationTable,
  DocumentationTypefaces,
} from "@chouket/weave-ui/documentation";
import { palette } from "@chouket/weave-tokens";
import { ApiReference, normalizeSearch, searchApi } from "./ApiReference";
import { guides, headingId, resolveDocumentationHref } from "./content";
import { docsPath } from "./paths";
import { guideExcerpt } from "./search";
import { SiteTools, siteBrand, siteLinks, siteStatus } from "./site";

function headingText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      isValidElement<{ children: ReactNode }>(child)
        ? headingText(child.props.children)
        : String(child),
    )
    .join("");
}

// Content shown under a heading of a guide, by heading id, such as the swatches under "Colours".
const GuideExtras = createContext<Record<string, ReactNode>>({});

const brandExtras: Record<string, ReactNode> = {
  colours: (
    <DocumentationSwatches
      colours={[
        { name: "Paper", value: palette.paper },
        { name: "Graphite", value: palette.graphite },
        { name: "Petrol", value: palette.petrol },
        { name: "Copper", value: palette["copper-line"] },
      ]}
    />
  ),
  typefaces: (
    <DocumentationTypefaces
      typefaces={[
        {
          name: "Newsreader",
          family: "var(--ck-font-serif)",
          role: "Editorial headings",
        },
        {
          name: "Instrument Sans",
          family: "var(--ck-font-sans)",
          role: "Reading, controls and product screens",
        },
      ]}
    />
  ),
};

function GuideHeading({ children, node }: ComponentProps<"h2"> & ExtraProps) {
  const Heading = node?.tagName === "h3" ? "h3" : "h2";
  const id = headingId(headingText(children));
  const extra = useContext(GuideExtras)[id];
  return (
    <>
      <Heading className="ck-ui-section ck-ui-section__heading" id={id}>
        {children}
      </Heading>
      {extra}
    </>
  );
}

const markdownComponents: Components = {
  a: ({ node: _node, href, ...props }) => (
    <Link href={href && resolveDocumentationHref(href)} {...props} />
  ),
  p: ({ node: _node, ...props }) => <Text {...props} />,
  img: ({ node: _node, src, ...props }) => (
    <DocumentationImage src={src && resolveDocumentationHref(src)} {...props} />
  ),
  h2: GuideHeading,
  h3: GuideHeading,
  ol: ({ node: _node, ...props }) => (
    <ol className="ck-ui-content-list" {...props} />
  ),
  ul: ({ node: _node, ...props }) => (
    <ul className="ck-ui-content-list" {...props} />
  ),
  pre: ({ children }) => {
    const code = Children.toArray(children)[0];
    return (
      <CodeBlock>
        {isValidElement<{ children: string }>(code)
          ? code.props.children.trimEnd()
          : String(code)}
      </CodeBlock>
    );
  },
  table: ({ node: _node, ...props }) => <DocumentationTable {...props} />,
};

function searchQuery() {
  return new URLSearchParams(location.search).get("q")?.trim() ?? "";
}

function SearchResults() {
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(searchQuery()), []);

  if (!query)
    return <Text>Enter a word or a phrase to find a guide.</Text>;

  const terms = normalizeSearch(query).split(/\s+/);
  const results = guides.filter((guide) => {
    const searchable = normalizeSearch(`${guide.title} ${guide.markdown}`);
    return (
      guide.slug !== "index" && terms.every((term) => searchable.includes(term))
    );
  });
  const matches = searchApi(terms).flatMap(({ path, entries }) =>
    entries.map(({ id, name }) => ({ id, name, path })),
  );
  const count = results.length + matches.length;

  return (
    <Stack>
      <Status role="status">
        {count
          ? `${count} result${count > 1 ? "s" : ""} for “${query}”`
          : `No result for “${query}”`}
      </Status>
      {results.length > 0 && (
        <Section title="Guides">
          <ul className="weave-documentation-results">
            {results.map(({ href, title, markdown }) => (
              <li key={href}>
                <Link href={href}>{title}</Link>
                <Text tone="muted">
                  {guideExcerpt(markdown, terms).map(({ text, match }, index) =>
                    match ? <strong key={index}>{text}</strong> : text,
                  )}
                </Text>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {matches.length > 0 && (
        <Section title="API">
          <ContentList
            items={matches.map(({ id, name, path }) => (
              <Link key={id} href={docsPath(`/api-reference/#${id}`)}>
                <code>{name}</code> · {path}
              </Link>
            ))}
          />
        </Section>
      )}
    </Stack>
  );
}

// The home page offers one main action, then three paths through the documentation.
const homePaths = [
  {
    title: "Build pages",
    description:
      "Compose a page in Studio, add TypeScript fields and actions, and publish it with Site.",
    group: "Start",
  },
  {
    title: "Look up the API",
    description: "Find the exports, the React entry points and the CSS patterns.",
    group: "Reference",
  },
  {
    title: "Design system",
    description:
      "Apply the Chouket identity, the tokens and the accessibility checks, and browse the components.",
    group: "Design system",
  },
];

function HomePaths() {
  const links = siteLinks("").filter(({ href }) => href !== docsPath("/"));
  const upgrade = links.find(({ group }) => group === "Upgrade");
  return (
    <div className="weave-documentation-paths">
      <a
        className="ck-ui-button weave-documentation-start"
        data-tone="primary"
        href={docsPath("/first-code-project/")}
      >
        Start with your first project
      </a>
      {homePaths.map(({ title, description, group }) => (
        <Card key={group}>
          <Section title={title} description={description}>
            <ContentList
              items={links
                .filter((link) => link.group === group)
                .map(({ href, label }) => (
                  <Link key={href} href={href}>
                    {label}
                  </Link>
                ))}
            />
          </Section>
        </Card>
      ))}
      {upgrade && (
        <Text>
          Already using Weave UI?{" "}
          <Link href={upgrade.href}>{upgrade.label}</Link>
        </Text>
      )}
    </div>
  );
}

type Guide = (typeof guides)[number];

function GuideContents({ guide }: { guide: Guide }) {
  return (
    <ContentList
      items={guide.sections.map(({ id, label }) => (
        <Link key={id} href={`#${id}`}>
          {label}
        </Link>
      ))}
    />
  );
}

export function Documentation({ page }: { page: string }) {
  const isHome = page === "index";
  const guide = guides.find(({ slug }) => slug === page);
  const title =
    guide?.title ?? (page === "search" ? "Search results" : "Page not found");
  const contents = guide && guide.sections.length > 0;
  // The header field shows the query of the search page, which only the browser knows.
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (page === "search") setQuery(searchQuery());
  }, [page]);

  return (
    <DocumentLayout
      brand={siteBrand}
      navigationLabel="Documentation"
      skipLabel="Skip to content"
      status={siteStatus}
      aside={
        contents ? (
          <nav className="weave-documentation-contents" aria-label="In this guide">
            <p className="ck-ui-eyebrow">In this guide</p>
            <GuideContents guide={guide} />
          </nav>
        ) : null
      }
      links={siteLinks(guide?.href ?? "")}
      tools={<SiteTools query={query} />}
    >
      <div
        className="ck-ui-section weave-documentation-head"
        id={headingId(title)}
      >
        <PageHead title={title} lead={guide?.description} />
        {contents && (
          <div className="weave-documentation-contents-disclosure">
            <Disclosure summary="In this guide">
              <GuideContents guide={guide} />
            </Disclosure>
          </div>
        )}
      </div>
      {guide ? (
        <DocumentationArticle aria-label={title}>
          <GuideExtras.Provider value={page === "brand" ? brandExtras : {}}>
            <Markdown
              components={markdownComponents}
              remarkPlugins={[remarkGfm]}
            >
              {guide.markdown}
            </Markdown>
          </GuideExtras.Provider>
          {isHome && <HomePaths />}
          {page === "api-reference" && <ApiReference />}
        </DocumentationArticle>
      ) : page === "search" ? (
        <SearchResults />
      ) : (
        <Link href={docsPath("/")}>Back to the documentation</Link>
      )}
    </DocumentLayout>
  );
}
