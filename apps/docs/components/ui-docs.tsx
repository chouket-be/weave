import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CodeBlock,
  ContentList,
  Disclosure,
  DocumentLayout,
  PageHead,
  Section,
  Text,
  ThemeSelect,
} from "@chouket/weave-ui/components";
import mark from "@chouket/weave-brand/vector/chouket-mark.svg?url";
import markDark from "@chouket/weave-brand/vector/chouket-mark-dark.svg?url";
import { copy, type Copy, type Language } from "./ui-docs-copy";
import { Authoring } from "./ui-authoring";
import { Patterns } from "./ui-docs-patterns";
import { Reference } from "./ui-reference";
import "@chouket/weave-ui/styles.css";

function GettingStarted({ text }: { text: Copy }) {
  return (
    <Section id="start" title={text.start}>
      <Disclosure summary={text.install}>
        <CodeBlock>{`npm install --save-exact @chouket/weave-ui`}</CodeBlock>
        <Text tone="muted">{text.installHelp}</Text>
      </Disclosure>
      <Text>{text.setup}</Text>
      <CodeBlock>{`import "@chouket/weave-ui/styles.css";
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
  const links = [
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

  return (
    <DocumentLayout
      brand={{ name: "Chouket UI", mark, markDark }}
      navigationLabel={text.navigation}
      skipLabel={text.skip}
      links={links}
      tools={
        <ThemeSelect
          label={text.theme}
          choices={{
            system: text.modes[0],
            light: text.modes[1],
            dark: text.modes[2],
          }}
        />
      }
    >
      <PageHead title="Chouket UI" lead={text.introduction} editorial />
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
