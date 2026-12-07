import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CodeBlock,
  ContentList,
  Disclosure,
  DocumentLayout,
  Field,
  Inline,
  PageHead,
  Section,
  Select,
  Text,
} from "@chouket/weave-ui/components";
import mark from "@chouket/weave-brand/vector/logo-outline.svg?url";
import { copy, type Copy, type Language } from "./ui-docs-copy";
import { Authoring } from "./ui-authoring";
import { Patterns } from "./ui-docs-patterns";
import { Reference } from "./ui-reference";
import "@chouket/weave-tokens/tokens.css";
import "@chouket/weave-ui/fonts.css";
import "@chouket/weave-ui/components.css";

type Theme = "system" | "light" | "dark";

function GettingStarted({ text }: { text: Copy }) {
  return (
    <Section id="start" title={text.start}>
      <Disclosure summary={text.install}>
        <CodeBlock>{`npm ci
ui_archives=$(mktemp -d)
npm pack -w @chouket/weave-tokens -w @chouket/weave-brand -w @chouket/weave-ui \\
  --pack-destination "$ui_archives"

cd /path/to/react-app
npm install "$ui_archives"/chouket-weave-*.tgz`}</CodeBlock>
        <Text tone="muted">{text.installHelp}</Text>
      </Disclosure>
      <Text>{text.setup}</Text>
      <CodeBlock>{`import "@chouket/weave-tokens/tokens.css";
import "@chouket/weave-ui/fonts.css";
import "@chouket/weave-ui/components.css";
import { Button } from "@chouket/weave-ui/components";

export function App() {
  return <main className="ck-ui"><Button>${text.save}</Button></main>;
}`}</CodeBlock>
    </Section>
  );
}

function Guide() {
  const language: Language = "en";
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("ck-docs-theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });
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
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    localStorage.setItem("ck-docs-theme", theme);
  }, [theme]);

  useEffect(() => {
    const sync = () => setFragment(location.hash);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <DocumentLayout
      brand={{ name: "Chouket UI", mark }}
      navigationLabel={text.navigation}
      skipLabel={text.skip}
      links={links}
      tools={
        <Inline>
          <Field label={text.theme} inline>
            <Select
              value={theme}
              options={["system", "light", "dark"].map((value, index) => ({
                value,
                label: text.modes[index],
              }))}
              onChange={(event) => setTheme(event.target.value as Theme)}
            />
          </Field>
        </Inline>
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
