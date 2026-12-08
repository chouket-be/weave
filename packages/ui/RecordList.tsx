import React, { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  ActionBar,
  Button,
  Card,
  DataTable,
  Field,
  FilterChips,
  Input,
  Link,
  Notice,
  Section,
} from "./components";
import { recordTitle, type Block, type Project } from "@chouket/weave";

/** A record as the records adapter returns it. `created` is an ISO 8601 time. */
export type StoredRecord = {
  id: string;
  values: Record<string, string | number>;
  created: string;
};

/**
 * Which records a list asks for: `where` keeps the records whose field holds that value, `q` the ones whose text
 * fields contain that text, `sort` orders them by a field (`field` ascending, `-field` descending, `created` for the
 * creation time); `limit` and `offset` page through them.
 */
export type RecordQuery = {
  where?: Record<string, string>;
  q?: string;
  sort?: string;
  limit?: number;
  offset?: number;
};

/** Where a page reads and writes its records. A rejected promise carries the message shown to the visitor. */
export type RecordsAdapter = {
  /** The records that match, and how many match before paging. */
  list(
    object: string,
    query?: RecordQuery,
  ): Promise<{ records: StoredRecord[]; total: number }>;
  /** One record, or null when there is none with that id. */
  get(object: string, id: string): Promise<StoredRecord | null>;
  create(object: string, values: Record<string, string>): Promise<StoredRecord>;
  update(
    object: string,
    id: string,
    values: Record<string, string>,
  ): Promise<StoredRecord>;
  remove(object: string, id: string): Promise<void>;
  /** How many records hold each option of a choice field, among those that match `query`. */
  counts(
    object: string,
    field: string,
    query?: RecordQuery,
  ): Promise<Record<string, number>>;
};

/** What a page shows: a screen, and the record chosen on it. */
export type Route = { screen: string; record?: string };

/** The address a route link carries by default, for a new tab or a host without `onNavigate`. */
export function routeHref(route: Route) {
  const query = new URLSearchParams({ screen: route.screen });
  if (route.record !== undefined) query.set("record", route.record);
  return "?" + query.toString();
}

/** Calls `navigate` on a plain click; a click that opens a new tab or window follows the address. */
export function followRoute(
  event: MouseEvent<HTMLAnchorElement>,
  route: Route,
  navigate?: (route: Route) => void,
) {
  if (
    !navigate ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  navigate(route);
}

/** The labels a record list shows. */
export type RecordListLabels = {
  loading: string;
  noRecords: string;
  recordsUnavailable: string;
  all: string;
  search: string;
  more: string;
};

type DataObject = Project["data"][string];
type ListBlock = Extract<Block, { type: "list" }>;

const pageSize = 50;
const searchDelay = 250;

/**
 * The text of a record's field: its value, or for a link field the title of the record it points to. Titles are asked
 * once per record, again after `version` changes; until one arrives, the cell is empty.
 */
export function useLinkTitles(
  project: Project,
  records: RecordsAdapter | undefined,
  version: number,
  object: DataObject,
  keys: string[],
  rows: StoredRecord[],
) {
  const [titles, setTitles] = useState<Record<string, string>>({});
  const asked = useRef<{ epoch: number; names: Set<string> }>({
    epoch: 0,
    names: new Set(),
  });
  useEffect(() => {
    asked.current = { epoch: asked.current.epoch + 1, names: new Set() };
    setTitles({});
  }, [records, version]);
  useEffect(() => {
    if (!records) return;
    const { epoch, names } = asked.current;
    for (const key of keys) {
      const field = Object.hasOwn(object.fields, key)
        ? object.fields[key]!
        : undefined;
      const target = field?.type === "link" ? field.object : undefined;
      if (target === undefined || !Object.hasOwn(project.data, target))
        continue;
      for (const row of rows) {
        if (!Object.hasOwn(row.values, key)) continue;
        const id = String(row.values[key]);
        const name = JSON.stringify([target, id]);
        if (names.has(name)) continue;
        names.add(name);
        const done = (title: string) =>
          asked.current.epoch === epoch &&
          setTitles((known) => ({ ...known, [name]: title }));
        records.get(target, id).then(
          (record) =>
            done(record ? recordTitle(project.data[target]!, record) : ""),
          () => done(""),
        );
      }
    }
  }, [records, rows, keys, object, project, version]);
  return (row: StoredRecord, key: string) => {
    if (!Object.hasOwn(row.values, key) || !Object.hasOwn(object.fields, key))
      return "";
    const field = object.fields[key]!;
    const value = String(row.values[key]);
    if (field.type !== "link" || field.object === undefined) return value;
    const name = JSON.stringify([field.object, value]);
    return Object.hasOwn(titles, name) ? titles[name]! : "";
  };
}

/** A list block: its records in a table, narrowed by its filter and search, 50 at a time. */
export function RecordList({
  block,
  project,
  records,
  version,
  navigate,
  routeHref: href = routeHref,
  current,
  labels,
}: {
  block: ListBlock;
  project: Project;
  records?: RecordsAdapter;
  /** Changes when records change elsewhere on the page: the list and its counts reload. */
  version: number;
  navigate?: (route: Route) => void;
  /** The address of a row that opens a record. */
  routeHref?: (route: Route) => string;
  /** The id of the record shown beside the list: its row is marked as the current one. */
  current?: string;
  labels: RecordListLabels;
}) {
  const object: DataObject = project.data[block.object]!;
  const filterField =
    block.filter !== undefined &&
    Object.hasOwn(object.fields, block.filter) &&
    object.fields[block.filter]!.type === "choice"
      ? object.fields[block.filter]!
      : undefined;
  const [choice, setChoice] = useState("");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "failed" }
    | {
        status: "ready";
        rows: StoredRecord[];
        total: number;
        more: boolean;
        /** Why the next page did not load. */
        moreError?: string;
      }
  >({ status: "loading" });
  const [counts, setCounts] = useState<Record<string, number>>();
  // Every query gets a number: an answer to an older one is dropped.
  const generation = useRef(0);
  const table = useRef<HTMLDivElement>(null);
  const focusTable = useRef(false);

  const where =
    filterField && choice ? { [block.filter!]: choice } : undefined;
  const sort = block.sort
    ? (block.sort.direction === "desc" ? "-" : "") + block.sort.field
    : "-created";
  const query: RecordQuery = { where, q: q || undefined, sort };
  const queryKey = JSON.stringify([block.object, query]);

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), searchDelay);
    return () => clearTimeout(timer);
  }, [typed]);

  // The first page; `query` is a new object each render, `queryKey` says when it changed.
  useEffect(() => {
    if (!records) return;
    const current = ++generation.current;
    setState({ status: "loading" });
    records
      .list(block.object, { ...query, limit: pageSize, offset: 0 })
      .then(
        ({ records: rows, total }) =>
          current === generation.current &&
          setState({ status: "ready", rows, total, more: false }),
        () => current === generation.current && setState({ status: "failed" }),
      );
  }, [records, queryKey, version]);

  useEffect(() => {
    if (!records || !filterField) return;
    let current = true;
    records.counts(block.object, block.filter!, { q: q || undefined }).then(
      (next) => current && setCounts(next),
      () => current && setCounts(undefined),
    );
    return () => {
      current = false;
    };
  }, [records, block.object, block.filter, filterField, q, version]);

  const rows = state.status === "ready" ? state.rows : [];
  const cell = useLinkTitles(project, records, version, object, block.columns, rows);

  useEffect(() => {
    if (focusTable.current && state.status === "ready" && !state.more) {
      focusTable.current = false;
      if (state.rows.length >= state.total)
        table.current?.querySelector<HTMLElement>('[role="region"]')?.focus();
    }
  }, [state]);

  async function more() {
    if (!records || state.status !== "ready" || state.more) return;
    const current = generation.current;
    setState({ ...state, more: true, moreError: undefined });
    try {
      const next = await records.list(block.object, {
        ...query,
        limit: pageSize,
        offset: state.rows.length,
      });
      if (current !== generation.current) return;
      focusTable.current = true;
      setState({
        status: "ready",
        rows: [...state.rows, ...next.records],
        total: next.total,
        more: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : error;
      if (current === generation.current)
        setState({
          ...state,
          more: false,
          moreError:
            typeof message === "string" && message.trim()
              ? message
              : labels.recordsUnavailable,
        });
    }
  }

  const keys = block.columns.filter((key) => Object.hasOwn(object.fields, key));
  return (
    <Card>
      <Section title={block.title}>
        {records && (filterField || block.search) && (
          <div className="weave-list-tools">
            {filterField && (
              <FilterChips
                label={filterField.label}
                value={choice}
                onChange={setChoice}
                chips={[
                  { value: "", label: labels.all },
                  ...(filterField.options ?? []).map((option) => ({
                    value: option,
                    label: option,
                    count:
                      counts && Object.hasOwn(counts, option)
                        ? counts[option]
                        : undefined,
                  })),
                ]}
              />
            )}
            {block.search && (
              <Field label={labels.search}>
                <Input
                  type="search"
                  value={typed}
                  onChange={(event) => setTyped(event.currentTarget.value)}
                />
              </Field>
            )}
          </div>
        )}
        {!records || state.status === "failed" ? (
          <Notice>{labels.recordsUnavailable}</Notice>
        ) : (
          <>
            <div
              ref={table}
              className="weave-list-rows"
              aria-busy={state.status === "loading" || undefined}
            >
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
                      if (index > 0 || block.opens === undefined)
                        return [key, text];
                      const route = { screen: block.opens, record: row.id };
                      return [
                        key,
                        <Link
                          href={href(route)}
                          aria-current={row.id === current ? "true" : undefined}
                          onClick={(event) =>
                            followRoute(event, route, navigate)
                          }
                        >
                          {text || recordTitle(object, row)}
                        </Link>,
                      ];
                    }),
                  ),
                }))}
                empty={
                  state.status === "loading" ? labels.loading : labels.noRecords
                }
              />
            </div>
            {state.status === "ready" && state.rows.length < state.total && (
              <>
                <ActionBar>
                  <Button onClick={more} aria-busy={state.more || undefined}>
                    {labels.more}
                  </Button>
                </ActionBar>
                {/* Present with the button, so that a refused page is announced. */}
                <div className="weave-feedback" role="status">
                  {state.moreError && (
                    <Notice tone="danger">{state.moreError}</Notice>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </Section>
    </Card>
  );
}
