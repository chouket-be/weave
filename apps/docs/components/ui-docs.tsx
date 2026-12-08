import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CodeBlock,
  ContentList,
  Disclosure,
  DocumentLayout,
  Link,
  PageHead,
  Section,
  Text,
} from "@chouket/weave-ui/components";
import { docsPath } from "../paths";
import { SiteTools, siteBrand, siteLinks, siteStatus } from "../site";
import { copy, type Copy, type Language } from "./ui-docs-copy";
import { Authoring } from "./ui-authoring";
import { Patterns } from "./ui-docs-patterns";
import { Reference } from "./ui-reference";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";

function GettingStarted({ text }: { text: Copy }) {
  return (
    <Section id="start" title={text.start}>
      <Disclosure summary={text.install}>
        <CodeBlock>{`npm install --save-exact @chouket/weave-ui`}</CodeBlock>
        <Text tone="muted">{text.installHelp}</Text>
      </Disclosure>
      <Text>{text.setup}</Text>
      <CodeBlock>{`import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import { Button } from "@chouket/weave-ui/components";

export function App() {
  return <main className="ck-ui"><Button>${text.save}</Button></main>;
}`}</CodeBlock>
    </Section>
  );
}

function Guide() {
  const language: Language = "en";
  const [fragment, setFragment] = useState(() => location.hash);
  const text = copy[language];
  const sections = [
    ["#start", text.start],
    ["#build", text.build],
    ["#components", text.components],
    ["#patterns", text.patterns],
    ["#rules", text.rules],
  ].map(([href, label]) => ({
    href,
    label,
    current:
      fragment === href ||
      (href === "#components" && /^#components?-/.test(fragment)),
  }));

  useEffect(() => {
    const sync = () => setFragment(location.hash);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const contents = (
    <ContentList
      items={sections.map(({ href, label, current }) => (
        <Link
          key={href}
          href={href}
          aria-current={current ? "location" : undefined}
        >
          {label}
        </Link>
      ))}
    />
  );

  return (
    <DocumentLayout
      brand={siteBrand}
      status={siteStatus}
      navigationLabel={text.navigation}
      skipLabel={text.skip}
      links={siteLinks(docsPath("/components/ui.html"))}
      tools={<SiteTools />}
      aside={
        <nav className="weave-documentation-contents" aria-label={text.onThisPage}>
          <p className="ck-ui-eyebrow">{text.onThisPage}</p>
          {contents}
        </nav>
      }
    >
      <div className="weave-documentation-head">
        <PageHead title={text.title} lead={text.introduction} editorial />
        <div className="weave-documentation-contents-disclosure">
          <Disclosure summary={text.onThisPage}>{contents}</Disclosure>
        </div>
      </div>
      <GettingStarted text={text} />
      <Authoring language={language} />
      <Reference text={text} language={language} fragment={fragment} />
      <Patterns text={text} />
      <Section id="rules" title={text.rules}>
        <ContentList items={text.rulesList} />
      </Section>
    </DocumentLayout>
  );
}

createRoot(document.getElementById("ui-docs")!).render(<Guide />);
