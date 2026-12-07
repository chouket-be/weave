import {
  Children,
  isValidElement,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Button,
  Card,
  CodeBlock,
  ContentList,
  Disclosure,
  DocumentLayout,
  Input,
  Link,
  PageHead,
  Section,
  Stack,
  Status,
  StatusPill,
  Text,
  ThemeSelect,
} from "@chouket/weave-ui/components";
import {
  DocumentationArticle,
  DocumentationImage,
  DocumentationSearch,
  DocumentationTable,
} from "@chouket/weave-ui/documentation";
import mark from "@chouket/weave-brand/weave/weave-mark.svg?inline";
import markDark from "@chouket/weave-brand/weave/weave-mark-dark.svg?inline";
import { ApiReference, normalizeSearch, searchApi } from "./ApiReference";
import { guides, headingId, resolveDocumentationHref } from "./content";
import { docsPath } from "./paths";
import { guideExcerpt } from "./search";
import { version } from "../../packages/ui/package.json";

function headingText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      isValidElement<{ children: ReactNode }>(child)
        ? headingText(child.props.children)
        : String(child),
    )
    .join("");
}

function GuideHeading({ children, node }: ComponentProps<"h2"> & ExtraProps) {
  const Heading = node?.tagName === "h3" ? "h3" : "h2";
  return (
    <Heading
      className="ck-ui-section ck-ui-section__heading"
      id={headingId(headingText(children))}
    >
      {children}
    </Heading>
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

function GuideDirectory() {
  return (
    <Stack>
      {guides
        .filter(({ slug }) => slug !== "index")
        .map(({ href, label, description }) => (
          <Card key={href}>
            <Section
              title={<Link href={href}>{label}</Link>}
              description={description}
            />
          </Card>
        ))}
    </Stack>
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
      brand={{ name: "Weave", mark, markDark }}
      navigationLabel="Documentation"
      skipLabel="Skip to content"
      status={
        <>
          {`Version ${version}`} <StatusPill tone="warning">Alpha</StatusPill>
        </>
      }
      aside={
        contents ? (
          <nav className="weave-documentation-contents" aria-label="In this guide">
            <p className="ck-ui-eyebrow">In this guide</p>
            <GuideContents guide={guide} />
          </nav>
        ) : null
      }
      links={guides.map(({ slug, label, href, group }) => ({
        href,
        label,
        group,
        current: slug === page,
      }))}
      tools={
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
      }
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
          <Markdown components={markdownComponents} remarkPlugins={[remarkGfm]}>
            {guide.markdown}
          </Markdown>
          {isHome && <GuideDirectory />}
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
