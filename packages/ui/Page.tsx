import React, { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActionBar,
  Button,
  Card,
  DataTable,
  Field,
  Form,
  FormGrid,
  Input,
  Notice,
  Section,
  Select,
  Stack,
  Text,
  Textarea,
} from "./components";
import { ProjectField } from "./ProjectField";
import {
  placementBlocks,
  screenPlacements,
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
  loading: "Loading…",
  noRecords: "Nothing here yet.",
  recordsUnavailable: "These records are not available.",
  chooseOption: "Choose…",
};
export type PageLabels = typeof defaultLabels;

/** Where a page reads and writes the records of its list and entry blocks. A rejected promise carries the message shown to the visitor. */
export type RecordsAdapter = {
  list(
    object: string,
  ): Promise<{ id: string; values: Record<string, string | number> }[]>;
  create(object: string, values: Record<string, string>): Promise<void>;
};

type DataObject = Project["data"][string];

function ListBlock({
  block,
  object,
  records,
  version,
  labels,
}: {
  block: Extract<Block, { type: "list" }>;
  object: DataObject;
  records?: RecordsAdapter;
  version: number;
  labels: PageLabels;
}) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "failed" }
    | { status: "ready"; rows: Awaited<ReturnType<RecordsAdapter["list"]>> }
  >({ status: "loading" });
  useEffect(() => {
    if (!records) return;
    let current = true;
    records.list(block.object).then(
      (rows) => current && setState({ status: "ready", rows }),
      () => current && setState({ status: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [records, block.object, version]);
  const keys = block.columns.filter((key) => Object.hasOwn(object.fields, key));
  return (
    <Card>
      <Section title={block.title}>
        {!records || state.status === "failed" ? (
          <Notice>{labels.recordsUnavailable}</Notice>
        ) : (
          <DataTable
            caption={block.title}
            columns={keys.map((key) => ({
              key,
              label: object.fields[key]!.label,
            }))}
            rows={
              state.status === "ready"
                ? state.rows.map((row) => ({
                    id: row.id,
                    cells: Object.fromEntries(
                      keys.map((key) => [
                        key,
                        Object.hasOwn(row.values, key)
                          ? String(row.values[key])
                          : "",
                      ]),
                    ),
                  }))
                : []
            }
            empty={
              state.status === "loading" ? labels.loading : labels.noRecords
            }
          />
        )}
      </Section>
    </Card>
  );
}

function EntryBlock({
  block,
  object,
  records,
  onCreated,
  labels,
}: {
  block: Extract<Block, { type: "entry" }>;
  object: DataObject;
  records?: RecordsAdapter;
  onCreated: () => void;
  labels: PageLabels;
}) {
  const pending = useRef(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    tone: "success" | "danger";
  }>();
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !records) return;
    pending.current = true;
    const form = event.currentTarget;
    const values = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [key, String(value)]),
    );
    setSending(true);
    setResult(undefined);
    try {
      await records.create(block.object, values);
      form.reset();
      setResult({ message: block.confirmation, tone: "success" });
      onCreated();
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
      <Section title={block.title}>
        <Form onSubmit={send} aria-busy={sending || undefined}>
          <FormGrid>
            {block.fields.map((key) => {
              const field = Object.hasOwn(object.fields, key)
                ? object.fields[key]
                : undefined;
              if (!field) return null;
              return (
                <Field key={key} label={field.label}>
                  {field.type === "choice" ? (
                    <Select name={key} required={field.required}>
                      <option value="">{labels.chooseOption}</option>
                      {field.options?.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      name={key}
                      type={field.type}
                      step={field.type === "number" ? "any" : undefined}
                      required={field.required}
                    />
                  )}
                </Field>
              );
            })}
          </FormGrid>
          <ActionBar>
            <Button
              tone="primary"
              type="submit"
              disabled={sending || !records}
            >
              {sending ? labels.sending : block.button}
            </Button>
          </ActionBar>
          <div className="weave-feedback" role="status">
            {result && <Notice tone={result.tone}>{result.message}</Notice>}
          </div>
        </Form>
      </Section>
    </Card>
  );
}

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
  records,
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
  /** Reads and writes the records of list and entry blocks; without it those blocks show that records are unavailable. */
  records?: RecordsAdapter;
  selected?: string;
  onSelect?: (id: string) => void;
  placementHandle?: (placement: Placement) => ReactNode;
  labels?: PageLabels;
  contactNote?: string;
  showcaseHeading?: 1 | 2;
}) {
  const showcase = project.presentation === "showcase";
  // Until the page follows a route, it shows the first screen.
  const [firstScreen] = Object.keys(project.screens);
  const placements =
    firstScreen === undefined ? [] : screenPlacements(project, firstScreen);
  const hero =
    showcase && placements[0]?.type === "text" ? placements[0].id : undefined;
  const firstForm = showcase
    ? placements
        .flatMap((placement) => placementBlocks(project, placement))
        .find((block) => block.type === "form")?.id
    : undefined;
  const [recordsVersion, setRecordsVersion] = useState(0);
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
        {placements.map((placement) => (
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
              if (block.type === "list" || block.type === "entry") {
                const object = Object.hasOwn(project.data, block.object)
                  ? project.data[block.object]
                  : undefined;
                if (!object) return null;
                return block.type === "list" ? (
                  <ListBlock
                    key={block.id}
                    block={block}
                    object={object}
                    records={records}
                    version={recordsVersion}
                    labels={labels}
                  />
                ) : (
                  <EntryBlock
                    key={block.id}
                    block={block}
                    object={object}
                    records={records}
                    onCreated={() => setRecordsVersion((v) => v + 1)}
                    labels={labels}
                  />
                );
              }
              // Browse, record and related blocks are not rendered yet.
              if (block.type !== "text" && block.type !== "form") return null;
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
