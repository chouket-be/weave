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
  Tabs,
  Text,
  Textarea,
} from "./components";
import { ProjectField } from "./ProjectField";
import {
  RecordList,
  followRoute,
  routeHref as defaultRouteHref,
  type RecordsAdapter,
  type Route,
} from "./RecordList";
import {
  BrowseBlock,
  EntryBlock,
  TextBlock,
  type RecordContext,
} from "./RecordBlocks";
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
  screens: "Screens",
  noScreen: "This app has no screen yet.",
  emptyScreen: "This screen is empty.",
  all: "All",
  search: "Search",
  more: "Show more",
  chooseRecord: "Choose a record to see it here.",
  recordMissing: "This record no longer exists.",
  created: "Created",
  edit: "Edit",
  save: "Save",
  cancel: "Cancel",
  delete: "Delete",
  confirmDelete: "Delete this record? This cannot be undone.",
  back: "Back to the list",
};
export type PageLabels = typeof defaultLabels;

export type { RecordQuery, RecordsAdapter, Route, StoredRecord } from "./RecordList";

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
  route,
  onNavigate,
  routeHref = defaultRouteHref,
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
  /** Reads and writes the records of the data blocks; without it those blocks show that records are unavailable. */
  records?: RecordsAdapter;
  /** The screen and record shown. Without it, the page keeps its own route, starting on the first screen. */
  route?: Route;
  /** Called when a screen tab, a list row or a record link is chosen. With `route` and without it, links follow their address. */
  onNavigate?: (route: Route) => void;
  /** The address of a route, written on screen tabs and list rows; by default `?screen=<id>&record=<id>`. */
  routeHref?: (route: Route) => string;
  selected?: string;
  onSelect?: (id: string) => void;
  placementHandle?: (placement: Placement) => ReactNode;
  labels?: PageLabels;
  contactNote?: string;
  showcaseHeading?: 1 | 2;
}) {
  const showcase = project.presentation === "showcase";
  const screenIds = Object.keys(project.screens);
  const [ownRoute, setOwnRoute] = useState<Route>();
  const shown = route ?? ownRoute;
  const wanted = shown?.screen;
  const screen =
    wanted !== undefined && Object.hasOwn(project.screens, wanted)
      ? wanted
      : screenIds[0];
  // A record belongs to the screen it was chosen on.
  const chosen = screen === wanted ? shown?.record : undefined;
  const navigate =
    route && !onNavigate
      ? undefined
      : (next: Route) => {
          if (!route) setOwnRoute(next);
          onNavigate?.(next);
        };
  const placements =
    screen === undefined ? [] : screenPlacements(project, screen);
  const hero =
    showcase && placements[0]?.type === "text" ? placements[0].id : undefined;
  const firstForm = showcase
    ? placements
        .flatMap((placement) => placementBlocks(project, placement))
        .find((block) => block.type === "form")?.id
    : undefined;
  const [recordsVersion, setRecordsVersion] = useState(0);
  const context: RecordContext = {
    project,
    records,
    version: recordsVersion,
    changed: () => setRecordsVersion((version) => version + 1),
    navigate,
    routeHref,
    labels,
  };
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
      {screenIds.length > 1 && (
        <Tabs
          label={labels.screens}
          className="weave-screens"
          views={screenIds.map((id) => ({
            href: routeHref({ screen: id }),
            label: project.screens[id]!.label,
            current: id === screen,
            onClick: (event) => followRoute(event, { screen: id }, navigate),
          }))}
        />
      )}
      {screen === undefined ? (
        <Notice>{labels.noScreen}</Notice>
      ) : placements.length === 0 ? (
        <Notice>{labels.emptyScreen}</Notice>
      ) : null}
      <Stack key={screen}>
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
              if (
                block.type === "list" ||
                block.type === "entry" ||
                block.type === "browse"
              ) {
                if (!Object.hasOwn(project.data, block.object)) return null;
                return block.type === "list" ? (
                  <RecordList
                    key={block.id}
                    block={block}
                    project={project}
                    records={records}
                    version={recordsVersion}
                    navigate={navigate}
                    routeHref={routeHref}
                    labels={labels}
                  />
                ) : block.type === "entry" ? (
                  <EntryBlock key={block.id} block={block} context={context} />
                ) : (
                  <BrowseBlock
                    key={block.id}
                    block={block}
                    screen={screen!}
                    chosen={chosen}
                    context={context}
                  />
                );
              }
              // Record and related blocks only show inside a browse block's detail.
              if (block.type !== "text" && block.type !== "form") return null;
              return block.type === "text" ? (
                <TextBlock key={block.id} block={block} />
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
