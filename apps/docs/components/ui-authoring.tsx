import React from "react";
import {
  Card,
  CodeBlock,
  ContentList,
  DetailList,
  Disclosure,
  Inline,
  Link,
  Section,
  Stack,
  Text,
} from "@chouket/weave-ui/components";
import { RequestsScreen } from "./ui-examples/requests-screen";
import { RequestForm } from "./ui-examples/request-form";
import rawForm from "./ui-examples/request-form.tsx?raw";
import rawScreen from "./ui-examples/requests-screen.tsx?raw";
import rawAction from "./ui-examples/archive-request.tsx?raw";

const guide = {
  en: {
    title: "Build a screen",
    choose: "Choose by task",
    entry:
      "Assemble the screen around the user's task. Open a component reference to check its variants and props.",
    needs: [
      "Structure a screen and its views",
      "Filter a list and open a record",
      "Enter data and correct errors",
      "Confirm a decision and show the result",
      "Give an empty list a next action",
    ],
    sample: "Complete list and record example",
    sampleHelp:
      "Filter the requests, open a record and archive it. On a phone, the back button returns to the list. Copy requests-screen.tsx and archive-request.tsx into the same folder. Archiving updates the data locally.",
    form: "Responsive form example",
    formHelp:
      "Type “no” and pick a contact with the arrow keys and Enter or by clicking it. Attach a file and reset the form to clear the selection.",
    source: "Show code",
    download: "Download",
    author: "Create your own component",
    workflow: [
      "Start in the module with existing components and semantic tokens. ArchiveRequest composes ActionBar, Button and Confirm for this screen's action.",
      "Pass data and actions as props. Connect onArchive to the module server and keep the pending state and error message in the UI component.",
      "Check keyboard use, focus return, pending and error states, then light and dark modes at 320px and on desktop.",
      "When the UI serves several modules, propose it in packages/ui with a gallery example. Document its use in French and English, run npm run ui:docs to refresh types, then npm run check.",
    ],
  },
};

const recommendations = [
  ["PageHead", "ModuleViews", "ViewSwitcher"],
  ["FilterBar", "SplitView", "ListRow", "ListRowButton", "DetailList"],
  [
    "FormGrid",
    "SuggestionField",
    "FileField",
    "Field",
    "FieldHelp",
    "FieldError",
    "ChoiceGroup",
  ],
  ["Confirm", "Notice", "NoticeAction", "Pending"],
  ["EmptyState"],
];

function ExampleSources({
  text,
  files,
}: {
  text: (typeof guide)[keyof typeof guide];
  files: [string, string][];
}) {
  return (
    <Stack compact>
      {files.map(([name, raw]) => {
        const source = raw;
        return (
          <Disclosure
            key={name}
            summary={
              <>
                {text.source} <Text as="code">{name}</Text>
              </>
            }
          >
            <Link
              href={
                "data:text/plain;charset=utf-8," + encodeURIComponent(source)
              }
              download={name}
            >
              {text.download} {name}
            </Link>
            <CodeBlock>{source}</CodeBlock>
          </Disclosure>
        );
      })}
    </Stack>
  );
}

const screenFiles: [string, string][] = [
  ["requests-screen.tsx", rawScreen],
  ["archive-request.tsx", rawAction],
];
const formFiles: [string, string][] = [["request-form.tsx", rawForm]];

export function Authoring({ language }: { language: keyof typeof guide }) {
  const text = guide[language];
  return (
    <Section id="build" title={text.title} description={text.entry}>
      <Section title={text.choose} level={3}>
        <DetailList
          stacked
          items={recommendations.map((names, index) => ({
            label: text.needs[index],
            value: (
              <Inline>
                {names.map((name) => (
                  <Link key={name} href={"#component-" + name}>
                    <Text as="code">{name}</Text>
                  </Link>
                ))}
              </Inline>
            ),
          }))}
        />
      </Section>
      <Section title={text.sample} level={3} description={text.sampleHelp}>
        <Card>
          <RequestsScreen language={language} embedded />
        </Card>
        <ExampleSources text={text} files={screenFiles} />
      </Section>
      <Section title={text.form} level={3} description={text.formHelp}>
        <Card>
          <RequestForm language={language} />
        </Card>
        <ExampleSources text={text} files={formFiles} />
      </Section>
      <Section id="write-component" title={text.author} level={3}>
        <ContentList items={text.workflow} ordered />
      </Section>
    </Section>
  );
}
