import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ActionBar,
  Button,
  Card,
  DataTable,
  DetailList,
  Field,
  FieldHelp,
  Form,
  FormGrid,
  Input,
  Link,
  Notice,
  Section,
  Select,
  Text,
} from "./components";
import {
  RecordList,
  followRoute,
  useLinkTitles,
  type RecordListLabels,
  type RecordsAdapter,
  type Route,
  type StoredRecord,
} from "./RecordList";
import {
  browseScreen,
  recordTitle,
  type Block,
  type DataField,
  type Project,
} from "@chouket/weave";

type DataObject = Project["data"][string];
type BlockOf<T extends Block["type"]> = Extract<Block, { type: T }>;

/** The labels the record blocks show. */
export type RecordBlockLabels = RecordListLabels & {
  sending: string;
  chooseOption: string;
  chooseRecord: string;
  recordMissing: string;
  created: string;
  edit: string;
  save: string;
  cancel: string;
  delete: string;
  confirmDelete: string;
  back: string;
};

/** What every record block of a page shares. */
export type RecordContext = {
  project: Project;
  records?: RecordsAdapter;
  /** Changes when records change anywhere on the page: blocks reload. */
  version: number;
  /** Called after a block creates, updates or deletes a record. */
  changed: () => void;
  navigate?: (route: Route) => void;
  routeHref: (route: Route) => string;
  labels: RecordBlockLabels;
};

/** How many records a link select or a related block reads at most: the server's largest page. */
const readLimit = 500;

function failure(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message.trim() ? message : fallback;
}

function formValues(form: HTMLFormElement) {
  return Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, String(value)]),
  );
}

/** Focuses the first heading inside `container`, making it focusable from script only. */
function focusHeading(container: HTMLElement | null) {
  const heading = container?.querySelector<HTMLElement>("h1, h2, h3, h4, h5, h6");
  if (!heading) return false;
  heading.tabIndex = -1;
  heading.focus();
  return true;
}

function formatCreated(created: string) {
  const time = new Date(created);
  return Number.isNaN(time.getTime())
    ? created
    : time.toISOString().slice(0, 16).replace("T", " ");
}

type Choices = { id: string; title: string }[] | "failed";

/**
 * The records of every link field among `keys`, as select options named by their title, reloaded with `version`;
 * `"failed"` when they could not be read.
 */
function useLinkChoices(
  context: RecordContext,
  object: DataObject,
  keys: string[],
) {
  const { project, records, version } = context;
  const [choices, setChoices] = useState<Record<string, Choices>>({});
  const targets = keys.flatMap((key) => {
    const field = Object.hasOwn(object.fields, key)
      ? object.fields[key]!
      : undefined;
    return field?.type === "link" &&
      field.object !== undefined &&
      Object.hasOwn(project.data, field.object)
      ? [[key, field.object] as const]
      : [];
  });
  const targetsKey = JSON.stringify(targets);
  useEffect(() => {
    if (!records) return;
    let current = true;
    for (const [key, target] of targets) {
      const definition = project.data[target]!;
      records
        .list(target, { sort: definition.title ?? "created", limit: readLimit })
        .then(
          ({ records: rows }) =>
            current &&
            setChoices((known) => ({
              ...known,
              [key]: rows.map((row) => ({
                id: row.id,
                title: recordTitle(definition, row),
              })),
            })),
          () =>
            current && setChoices((known) => ({ ...known, [key]: "failed" })),
        );
    }
    return () => {
      current = false;
    };
  }, [records, project, targetsKey, version]);
  return choices;
}

/** One field of an entry or edit form; a link field chooses among the target's records. */
function FieldControl({
  name,
  field,
  value,
  choices,
  labels,
}: {
  name: string;
  field: DataField;
  value?: string;
  choices?: Choices;
  labels: RecordBlockLabels;
}) {
  const select = useRef<HTMLSelectElement>(null);
  const touched = useRef(false);
  const help = useId();
  const loaded = Array.isArray(choices);
  // Choices arrive after the first render: the select takes its value again, unless the visitor chose meanwhile.
  // The select stays in place, so focus stays on it.
  useEffect(() => {
    if (loaded && !touched.current && select.current)
      select.current.value = value ?? "";
  }, [loaded, value]);
  if (field.type === "choice" || field.type === "link") {
    const options =
      field.type === "choice"
        ? (field.options ?? []).map((option) => ({ id: option, title: option }))
        : [...(loaded ? choices : [])];
    // A value beyond the records read stays chosen.
    if (value && !options.some((option) => option.id === value))
      options.push({ id: value, title: value });
    const failed = field.type === "link" && choices === "failed";
    const control = (
      <Field label={field.label}>
        <Select
          ref={select}
          name={name}
          required={field.required}
          defaultValue={value ?? ""}
          onChange={() => (touched.current = true)}
          aria-busy={(field.type === "link" && !choices) || undefined}
          aria-describedby={failed ? help : undefined}
        >
          <option value="">{labels.chooseOption}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.title}
            </option>
          ))}
        </Select>
      </Field>
    );
    if (field.type !== "link") return control;
    // A link select keeps the same wrapper whether its choices load or fail, so it is never remounted.
    return (
      <div className="weave-field">
        {control}
        {failed && <FieldHelp id={help}>{labels.recordsUnavailable}</FieldHelp>}
      </div>
    );
  }
  return (
    <Field label={field.label}>
      <Input
        name={name}
        type={field.type}
        step={field.type === "number" ? "any" : undefined}
        required={field.required}
        defaultValue={value}
      />
    </Field>
  );
}

/** An entry block. With `linked`, its link field holds that record's id and is not shown. */
export function EntryBlock({
  block,
  context,
  linked,
}: {
  block: BlockOf<"entry">;
  context: RecordContext;
  linked?: string;
}) {
  const { project, records, labels } = context;
  const object = project.data[block.object]!;
  const pending = useRef(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    tone: "success" | "danger";
  }>();
  const choices = useLinkChoices(context, object, block.fields);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !records) return;
    pending.current = true;
    const form = event.currentTarget;
    const values = formValues(form);
    if (block.link !== undefined && linked !== undefined)
      values[block.link] = linked;
    setSending(true);
    setResult(undefined);
    try {
      await records.create(block.object, values);
      form.reset();
      setResult({ message: block.confirmation, tone: "success" });
      context.changed();
    } catch (error) {
      setResult({
        message: failure(error, labels.recordsUnavailable),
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
            {block.fields.map((key) =>
              Object.hasOwn(object.fields, key) && key !== block.link ? (
                <FieldControl
                  key={key}
                  name={key}
                  field={object.fields[key]!}
                  choices={choices[key]}
                  labels={labels}
                />
              ) : null,
            )}
          </FormGrid>
          <ActionBar>
            <Button tone="primary" type="submit" disabled={sending || !records}>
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

/** A text block. */
export function TextBlock({ block }: { block: BlockOf<"text"> }) {
  return (
    <Card>
      <Section title={block.title}>
        <Text className="weave-text-block">{block.body}</Text>
      </Section>
    </Card>
  );
}

/**
 * A record block: the chosen fields of the browsed record, which it edits and deletes. With `via`, the record the
 * browsed one links to, read only, its title a link to where that object is browsed.
 */
function RecordBlock({
  block,
  browsed,
  context,
  onRemoved,
}: {
  block: BlockOf<"record">;
  browsed: StoredRecord;
  context: RecordContext;
  onRemoved: () => void;
}) {
  const { project, records, version, labels } = context;
  const object = project.data[block.object]!;
  const linkedId =
    block.via !== undefined && Object.hasOwn(browsed.values, block.via)
      ? String(browsed.values[block.via])
      : undefined;
  const [linked, setLinked] = useState<
    StoredRecord | "loading" | "missing" | "failed"
  >("loading");
  useEffect(() => {
    if (block.via === undefined || linkedId === undefined || !records) return;
    let current = true;
    records.get(block.object, linkedId).then(
      (record) => current && setLinked(record ?? "missing"),
      () => current && setLinked("failed"),
    );
    return () => {
      current = false;
    };
  }, [records, block.object, block.via, linkedId, version]);
  const record =
    block.via === undefined
      ? browsed
      : typeof linked === "object"
        ? linked
        : undefined;
  const keys = block.fields.filter((key) => Object.hasOwn(object.fields, key));
  const rows = useMemo(() => (record ? [record] : []), [record]);
  const cell = useLinkTitles(project, records, version, object, keys, rows);
  const choices = useLinkChoices(context, object, keys);

  const [mode, setMode] = useState<"show" | "edit" | "confirm">("show");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const pending = useRef(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const editForm = useRef<HTMLFormElement>(null);
  const focusNext = useRef<"edit" | "delete" | "cancel" | "form" | undefined>(
    undefined,
  );
  const question = useId();
  useEffect(() => {
    const target = focusNext.current;
    if (!target || busy) return;
    focusNext.current = undefined;
    if (target === "form") {
      editForm.current
        ?.querySelector<HTMLElement>("input, select, textarea")
        ?.focus();
      return;
    }
    (target === "edit"
      ? editButton
      : target === "delete"
        ? deleteButton
        : cancelButton
    ).current?.focus();
  }, [mode, busy]);

  function show(focus: "edit" | "delete") {
    focusNext.current = focus;
    setMode("show");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !records || !record) return;
    pending.current = true;
    // The server replaces every value: keep the fields this block does not show.
    const kept = Object.fromEntries(
      Object.entries(record.values)
        .filter(([key]) => Object.hasOwn(object.fields, key))
        .map(([key, value]) => [key, String(value)]),
    );
    const values = { ...kept, ...formValues(event.currentTarget) };
    setBusy(true);
    setError(undefined);
    try {
      await records.update(block.object, record.id, values);
      show("edit");
      context.changed();
    } catch (refusal) {
      setError(failure(refusal, labels.recordsUnavailable));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function remove() {
    if (pending.current || !records || !record) return;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await records.remove(block.object, record.id);
      // Leave the record before reloading: a host that updates its route later must not read it again.
      onRemoved();
      context.changed();
    } catch (refusal) {
      setError(failure(refusal, labels.recordsUnavailable));
      show("delete");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  let body: React.ReactNode;
  if (block.via !== undefined && linkedId === undefined)
    body = <Text tone="muted">{labels.noRecords}</Text>;
  else if (!record)
    body = (
      <Notice aria-busy={linked === "loading" || undefined}>
        {linked === "missing"
          ? labels.recordMissing
          : linked === "failed"
            ? labels.recordsUnavailable
            : labels.loading}
      </Notice>
    );
  else if (mode === "edit")
    body = (
      <Form ref={editForm} onSubmit={save} aria-busy={busy || undefined}>
        <FormGrid>
          {keys.map((key) => (
            <FieldControl
              key={key}
              name={key}
              field={object.fields[key]!}
              value={
                Object.hasOwn(record.values, key)
                  ? String(record.values[key])
                  : undefined
              }
              choices={choices[key]}
              labels={labels}
            />
          ))}
        </FormGrid>
        <ActionBar>
          <Button onClick={() => show("edit")} disabled={busy}>
            {labels.cancel}
          </Button>
          <Button tone="primary" type="submit" disabled={busy}>
            {busy ? labels.sending : labels.save}
          </Button>
        </ActionBar>
      </Form>
    );
  else {
    const screen =
      block.via === undefined ? undefined : browseScreen(project, block.object);
    const route = screen && { screen, record: record.id };
    body = (
      <>
        {route && (
          <Text>
            <Link
              href={context.routeHref(route)}
              onClick={(event) => followRoute(event, route, context.navigate)}
            >
              {recordTitle(object, record)}
            </Link>
          </Text>
        )}
        <DetailList
          label={block.title}
          items={[
            ...keys.map((key) => ({
              label: object.fields[key]!.label,
              value: cell(record, key),
            })),
            {
              label: labels.created,
              value: (
                <time dateTime={record.created}>
                  {formatCreated(record.created)}
                </time>
              ),
            },
          ]}
        />
        {block.via === undefined &&
          (mode === "confirm" ? (
            <div
              className="weave-confirm"
              role="group"
              aria-labelledby={question}
            >
              <Text id={question}>{labels.confirmDelete}</Text>
              <ActionBar>
                <Button
                  ref={cancelButton}
                  onClick={() => show("delete")}
                  disabled={busy}
                >
                  {labels.cancel}
                </Button>
                <Button
                  tone="danger-fill"
                  onClick={remove}
                  disabled={busy}
                  aria-busy={busy || undefined}
                >
                  {labels.delete}
                </Button>
              </ActionBar>
            </div>
          ) : (
            <ActionBar>
              <Button
                ref={deleteButton}
                tone="danger"
                disabled={!records}
                onClick={() => {
                  setError(undefined);
                  focusNext.current = "cancel";
                  setMode("confirm");
                }}
              >
                {labels.delete}
              </Button>
              <Button
                ref={editButton}
                tone="primary"
                disabled={!records}
                onClick={() => {
                  setError(undefined);
                  // The button leaves with the form: focus moves to its first field.
                  focusNext.current = "form";
                  setMode("edit");
                }}
              >
                {labels.edit}
              </Button>
            </ActionBar>
          ))}
      </>
    );
  }
  return (
    <Card>
      <Section title={block.title}>
        {body}
        {block.via === undefined && (
          <div className="weave-feedback" role="status">
            {error && <Notice tone="danger">{error}</Notice>}
          </div>
        )}
      </Section>
    </Card>
  );
}

/** A related block: the records of `object` whose `link` field points to the browsed record. */
function RelatedBlock({
  block,
  browsed,
  context,
}: {
  block: BlockOf<"related">;
  browsed: StoredRecord;
  context: RecordContext;
}) {
  const { project, records, version, labels } = context;
  const object = project.data[block.object]!;
  const [state, setState] = useState<
    | { status: "loading"; rows?: StoredRecord[] }
    | { status: "failed" }
    | { status: "ready"; rows: StoredRecord[] }
  >({ status: "loading" });
  useEffect(() => {
    if (!records) return;
    let current = true;
    // The rows stay while they reload.
    setState((previous) => ({
      status: "loading",
      rows: previous.status === "failed" ? undefined : previous.rows,
    }));
    records
      .list(block.object, {
        where: { [block.link]: browsed.id },
        // A conversation reads from the oldest; a table shows the newest first, as lists do.
        sort: block.display === "stack" ? "created" : "-created",
        limit: readLimit,
      })
      .then(
        ({ records: rows }) => current && setState({ status: "ready", rows }),
        () => current && setState({ status: "failed" }),
      );
    return () => {
      current = false;
    };
  }, [records, block.object, block.link, block.display, browsed.id, version]);
  const rows = (state.status === "failed" ? undefined : state.rows) ?? [];
  const keys = block.columns.filter((key) => Object.hasOwn(object.fields, key));
  const cell = useLinkTitles(project, records, version, object, keys, rows);
  const screen = browseScreen(project, block.object);
  const busy = state.status === "loading" || undefined;
  let body: React.ReactNode;
  if (!records || state.status === "failed")
    body = <Notice>{labels.recordsUnavailable}</Notice>;
  else if (block.display === "table")
    body = (
      <div className="weave-list-rows" aria-busy={busy}>
        <DataTable
          caption={block.title}
          columns={keys.map((key) => ({
            key,
            label: object.fields[key]!.label,
          }))}
          rows={rows.map((row) => ({
            id: row.id,
            cells: Object.fromEntries(
              keys.map((key, index) => {
                const text = cell(row, key);
                if (index > 0 || screen === undefined) return [key, text];
                const route = { screen, record: row.id };
                return [
                  key,
                  <Link
                    href={context.routeHref(route)}
                    onClick={(event) =>
                      followRoute(event, route, context.navigate)
                    }
                  >
                    {text || recordTitle(object, row)}
                  </Link>,
                ];
              }),
            ),
          }))}
          empty={state.status === "loading" ? labels.loading : labels.noRecords}
        />
      </div>
    );
  else if (rows.length === 0)
    body = (
      <Text tone="muted" aria-busy={busy}>
        {state.status === "loading" ? labels.loading : labels.noRecords}
      </Text>
    );
  else
    body = (
      <ol className="weave-stack" aria-label={block.title} aria-busy={busy}>
        {rows.map((row) => {
          const head = keys
            .slice(0, -1)
            .map((key) => cell(row, key))
            .filter((text) => text.trim())
            .join(" · ");
          const last = keys.length ? cell(row, keys[keys.length - 1]!) : "";
          return (
            <li key={row.id}>
              {head && <p className="weave-stack-head">{head}</p>}
              <p className="weave-stack-body">{last}</p>
            </li>
          );
        })}
      </ol>
    );
  return (
    <Card>
      <Section title={block.title}>{body}</Section>
    </Card>
  );
}

/**
 * A browse block: its records in a list, and beside it the detail of the chosen one (`chosen`, the route's record).
 * Below 900 px wide, the detail replaces the list and offers a link back to it.
 */
export function BrowseBlock({
  block,
  screen,
  chosen,
  context,
}: {
  block: BlockOf<"browse">;
  screen: string;
  chosen?: string;
  context: RecordContext;
}) {
  const { project, records, version, labels } = context;
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "missing" }
    | { status: "failed" }
    | { status: "ready"; record: StoredRecord }
  >({ status: "loading" });
  useEffect(() => {
    if (chosen === undefined || !records) return;
    let current = true;
    // While the same record reloads, its detail stays: forms keep their input and their feedback.
    setState((previous) =>
      previous.status === "ready" && previous.record.id === chosen
        ? previous
        : { status: "loading" },
    );
    records.get(block.object, chosen).then(
      (record) =>
        current &&
        setState(record ? { status: "ready", record } : { status: "missing" }),
      () => current && setState({ status: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [records, block.object, chosen, version]);

  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const previous = useRef(chosen);
  const focusList = useRef(false);
  const focusDetail = useRef(false);
  // Focus follows the content when what it was on goes away: to the detail when it replaces the list, to the list
  // heading when the detail closes or its record is deleted.
  useEffect(() => {
    if (previous.current === chosen) return;
    previous.current = chosen;
    const active = document.activeElement;
    const within =
      !active || active === document.body || !!root.current?.contains(active);
    const listShown = !!list.current?.getClientRects().length;
    if (chosen === undefined) {
      if (within || focusList.current) focusHeading(list.current);
    } else if (within && !listShown) focusDetail.current = true;
    focusList.current = false;
  }, [chosen]);
  useEffect(() => {
    if (!focusDetail.current || state.status === "loading") return;
    focusDetail.current = false;
    if (!focusHeading(detail.current))
      detail.current?.querySelector<HTMLElement>("a")?.focus();
  }, [state]);

  const listBlock: BlockOf<"list"> = {
    id: block.id,
    component: block.component,
    type: "list",
    title: block.title,
    object: block.object,
    columns: block.columns,
    filter: block.filter,
    search: block.search,
    sort: block.sort,
    opens: screen,
  };
  const back = { screen };
  const removed = () => {
    focusList.current = true;
    if (context.navigate) context.navigate(back);
    else window.location.assign(context.routeHref(back));
  };
  let body: React.ReactNode;
  if (chosen === undefined) body = <Notice>{labels.chooseRecord}</Notice>;
  else if (!records || state.status === "failed")
    body = <Notice>{labels.recordsUnavailable}</Notice>;
  else if (state.status === "missing")
    body = <Notice>{labels.recordMissing}</Notice>;
  else if (state.status === "loading")
    body = <Notice aria-busy>{labels.loading}</Notice>;
  else {
    const record = state.record;
    body = block.detail.map((member) => {
      const key = member.id + " " + record.id;
      if (member.type === "record")
        return (
          <RecordBlock
            key={key}
            block={member}
            browsed={record}
            context={context}
            onRemoved={removed}
          />
        );
      if (member.type === "related")
        return (
          <RelatedBlock
            key={key}
            block={member}
            browsed={record}
            context={context}
          />
        );
      if (member.type === "entry")
        return (
          <EntryBlock
            key={key}
            block={member}
            context={context}
            linked={record.id}
          />
        );
      if (member.type === "text") return <TextBlock key={key} block={member} />;
      return null;
    });
  }
  return (
    <div
      ref={root}
      className="weave-browse"
      data-chosen={chosen !== undefined || undefined}
    >
      <div ref={list} className="weave-browse-list">
        <RecordList
          block={listBlock}
          project={project}
          records={records}
          version={version}
          navigate={context.navigate}
          routeHref={context.routeHref}
          current={chosen}
          labels={labels}
        />
      </div>
      <div ref={detail} className="weave-browse-detail">
        {chosen !== undefined && (
          <Link
            className="weave-browse-back"
            href={context.routeHref(back)}
            onClick={(event) => followRoute(event, back, context.navigate)}
          >
            {labels.back}
          </Link>
        )}
        {body}
      </div>
    </div>
  );
}
