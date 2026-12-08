import React, { useRef, useState, type ReactNode } from "react";
import {
  ActionBar,
  Button,
  Card,
  Field,
  Form,
  FormGrid,
  Input,
  Notice,
  Section,
  Stack,
  Text,
  Textarea,
} from "./components";
import { ProjectField } from "./ProjectField";
import {
  placementBlocks,
  renderedBlocks,
  type Block,
  type ComponentCode,
  type Project,
  type Placement,
  executeFlow,
  type Flow,
  type Submit,
} from "@chouket/weave";

const defaultLabels = {
  navigation: "Site navigation",
  contact: "Contact us",
  name: "Name",
  email: "Email address",
  message: "Message",
  sending: "Sending…",
  customField: "Custom field",
  pendingField: "Custom field waiting for project code.",
};
export type PageLabels = typeof defaultLabels;

function ContactForm({
  block,
  flow,
  component,
  code,
  submit,
  formId,
  labels,
  contactNote,
}: {
  block: Extract<Block, { type: "form" }>;
  flow: Flow;
  component: Project["components"][string];
  code?: string;
  submit: Submit;
  formId?: string;
  labels: PageLabels;
  contactNote?: string;
}) {
  const pending = useRef(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    tone: "success" | "danger";
  }>();
  const [value, setValue] = useState("");
  const [ready, setReady] = useState(false);
  const [reset, setReset] = useState(0);
  const blocked = !!component.field && (!code || !ready);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || blocked) return;
    pending.current = true;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSending(true);
    setResult(undefined);
    try {
      const feedback = await executeFlow(flow, (action) =>
        submit(action, data, block.id),
      );
      if (feedback.reset) {
        form.reset();
        setValue("");
        setReady(false);
        setReset((version) => version + 1);
      }
      setResult({
        message: feedback.message,
        tone: feedback.reset ? "success" : "danger",
      });
    } catch (error) {
      setResult({
        message: String(error instanceof Error ? error.message : error),
        tone: "danger",
      });
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  return (
    <Card>
      <Section id={formId} title={block.title}>
        <Form onSubmit={send} aria-busy={sending || undefined}>
          <FormGrid>
            <Field label={labels.name}>
              <Input
                name="name"
                autoComplete="name"
                maxLength={formId ? 100 : undefined}
                required
              />
            </Field>
            <Field label={labels.email}>
              <Input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={formId ? 254 : undefined}
                required
              />
            </Field>
          </FormGrid>
          <Field label={labels.message}>
            <Textarea
              name="message"
              rows={4}
              maxLength={formId ? 5000 : undefined}
              required
            />
          </Field>
          {component.field &&
            (code ? (
              <>
                <ProjectField
                  key={reset}
                  label={component.label + " · " + labels.customField}
                  code={code}
                  onValue={setValue}
                  onReady={setReady}
                />
                <Input
                  type="hidden"
                  name={component.field.name}
                  value={value}
                />
              </>
            ) : (
              <Notice>{labels.pendingField}</Notice>
            ))}
          <ActionBar>
            <Button tone="primary" type="submit" disabled={sending || blocked}>
              {sending ? labels.sending : block.button}
            </Button>
          </ActionBar>
          {contactNote && <Text>{contactNote}</Text>}
          <div className="weave-feedback" role="status">
            {result && <Notice tone={result.tone}>{result.message}</Notice>}
          </div>
        </Form>
      </Section>
    </Card>
  );
}
/** Renders a Weave project. The host application supplies the submit adapter and the labels. */
export function Page({
  project,
  submit,
  selected,
  onSelect,
  placementHandle,
  components,
  labels = defaultLabels,
  contactNote,
  showcaseHeading = 1,
}: {
  project: Project;
  components?: ComponentCode;
  submit: Submit;
  selected?: string;
  onSelect?: (id: string) => void;
  placementHandle?: (placement: Placement) => ReactNode;
  labels?: PageLabels;
  contactNote?: string;
  showcaseHeading?: 1 | 2;
}) {
  const showcase = project.presentation === "showcase";
  const hero =
    showcase && project.blocks[0]?.type === "text"
      ? project.blocks[0].id
      : undefined;
  const firstForm = showcase
    ? renderedBlocks(project).find((block) => block.type === "form")?.id
    : undefined;
  const Title = showcaseHeading === 1 ? "h1" : "h2";
  const contactId = "weave-showcase-contact";
  return (
    <article className={showcase ? "ck-ui weave-showcase" : "ck-ui"}>
      {showcase && (
        <header className="weave-showcase-brand">
          <span>{project.name}</span>
          {firstForm && (
            <nav aria-label={labels.navigation}>
              <a href={"#" + contactId}>{labels.contact}</a>
            </nav>
          )}
        </header>
      )}
      <Stack>
        {project.blocks.map((placement) => (
          <div
            key={placement.id}
            className="weave-placement"
            data-placement-drop={onSelect ? placement.id : undefined}
            data-selected={placement.id === selected}
            onClickCapture={onSelect ? () => onSelect(placement.id) : undefined}
          >
            {placementHandle && (
              <div className="weave-placement-handle">
                {placementHandle(placement)}
              </div>
            )}
            {placementBlocks(project, placement).map((block) => {
              const code =
                components && Object.hasOwn(components, block.component)
                  ? components[block.component]
                  : undefined;
              if (block.type === "text" && block.id === hero)
                return (
                  <section key={block.id} className="weave-showcase-hero">
                    <Title>{block.title}</Title>
                    <p>{block.body}</p>
                    {firstForm && (
                      <a
                        className="ck-ui-button"
                        data-tone="primary"
                        href={"#" + contactId}
                      >
                        {labels.contact}
                      </a>
                    )}
                  </section>
                );
              // Lists and entries are rendered once the server-backed blocks land.
              if (block.type === "list" || block.type === "entry") return null;
              return block.type === "text" ? (
                <Card key={block.id}>
                  <Section title={block.title}>
                    <Text className="weave-text-block">{block.body}</Text>
                  </Section>
                </Card>
              ) : (
                <ContactForm
                  key={JSON.stringify([block.id, code])}
                  block={block}
                  flow={project.flows[block.flow]!}
                  component={project.components[block.component]!}
                  code={code}
                  submit={submit}
                  formId={block.id === firstForm ? contactId : undefined}
                  labels={labels}
                  contactNote={contactNote}
                />
              );
            })}
          </div>
        ))}
      </Stack>
    </article>
  );
}
