import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";
import "./ui-primitives.css";
import { DocumentLayout, PageHead } from "@chouket/weave-ui/components";
import { docsPath } from "../paths";
import { SiteTools, siteBrand, siteLinks, siteStatus } from "../site";
import {
  Page,
  type RecordQuery,
  type PageLabels,
  type RecordsAdapter,
  type Route,
  type StoredRecord,
} from "@chouket/weave-ui";
import { validate, type Project } from "@chouket/weave";
import bookings from "../../../templates/bookings/weave.json";
import requests from "../../../templates/requests/weave.json";

// The template is stored in an earlier format: validate normalizes it to the current one.
const template = validate(structuredClone(bookings));
const placements = template.screens.main!.blocks;
// The template plus a number field, to show that decimals are accepted.
const project: Project = {
  ...template,
  data: {
    booking: {
      ...template.data.booking!,
      fields: {
        ...template.data.booking!.fields,
        deposit: { label: "Deposit", type: "number" },
      },
    },
  },
  screens: {
    main: {
      ...template.screens.main!,
      blocks: placements.map((block) =>
        block.type === "list"
          ? { ...block, columns: [...block.columns, "deposit"] }
          : block.type === "entry"
            ? { ...block, fields: [...block.fields, "deposit"] }
            : block,
      ),
    },
  },
};
// A second copy with its own titles: each table is a region named by its title, and names must be unique on the page.
const refusingProject: Project = {
  ...project,
  screens: {
    main: {
      ...project.screens.main!,
      blocks: project.screens.main!.blocks.map((block) =>
        block.type === "list" ? { ...block, title: "Refused bookings list" } : block,
      ),
    },
  },
};
const submit = async () => {};

type Seed = Record<string, Record<string, string | number>[]>;

/**
 * An adapter that keeps the records in memory: the guide has no server. It answers queries as the Weave server does:
 * `where` on equal values, `q` in text fields ignoring case, `sort` on a field or `created`, then `limit` and `offset`.
 * It refuses as the server does too: a link to no record, and deleting a record that others link to.
 */
function memoryRecords(model: Project, seed: Seed = {}): RecordsAdapter {
  const start = Date.parse("2026-11-02T09:00:00Z");
  let made = 0;
  const store = new Map<string, StoredRecord[]>();
  // Blank values are left out, as the server does.
  const kept = (values: Record<string, string | number>) =>
    Object.fromEntries(Object.entries(values).filter(([, value]) => String(value).trim()));
  const checkLinks = (object: string, values: Record<string, string | number>) => {
    for (const [key, field] of Object.entries(model.data[object]?.fields ?? {})) {
      if (field.type !== "link" || !Object.hasOwn(values, key)) continue;
      if (!(store.get(field.object!) ?? []).some((record) => record.id === String(values[key])))
        throw new Error(field.label + ": no such record");
    }
  };
  const add = (object: string, values: Record<string, string | number>) => {
    made += 1;
    const record: StoredRecord = {
      id: object + "-" + made,
      values: kept(values),
      created: new Date(start + made * 3_600_000).toISOString(),
    };
    store.set(object, [...(store.get(object) ?? []), record]);
    return record;
  };
  for (const [object, rows] of Object.entries(seed)) for (const values of rows) add(object, values);
  const copy = (record: StoredRecord): StoredRecord => ({ ...record, values: { ...record.values } });
  const matching = (object: string, { where = {}, q }: RecordQuery = {}) => {
    const fields = model.data[object]?.fields ?? {};
    const text = Object.keys(fields).filter((key) => fields[key]!.type === "text");
    const needle = q?.toLowerCase();
    return (store.get(object) ?? []).filter(
      (record) =>
        Object.entries(where).every(([key, value]) => String(record.values[key] ?? "") === value) &&
        (!needle || text.some((key) => String(record.values[key] ?? "").toLowerCase().includes(needle))),
    );
  };
  const find = (object: string, id: string) => {
    const record = (store.get(object) ?? []).find((candidate) => candidate.id === id);
    if (!record) throw new Error("This record no longer exists.");
    return record;
  };
  return {
    list: async (object, query = {}) => {
      const sort = query.sort ?? "created";
      const field = sort.replace(/^-/, "");
      const value = (record: StoredRecord) =>
        field === "created" ? record.created : String(record.values[field] ?? "").toLowerCase();
      const sorted = matching(object, query).sort(
        (first, second) => (value(first) < value(second) ? -1 : value(first) > value(second) ? 1 : 0) * (sort.startsWith("-") ? -1 : 1),
      );
      const offset = query.offset ?? 0;
      return {
        records: sorted.slice(offset, offset + (query.limit ?? 100)).map(copy),
        total: sorted.length,
      };
    },
    get: async (object, id) => {
      const record = (store.get(object) ?? []).find((candidate) => candidate.id === id);
      return record ? copy(record) : null;
    },
    create: async (object, values) => {
      checkLinks(object, values);
      return copy(add(object, values));
    },
    update: async (object, id, values) => {
      const record = find(object, id);
      checkLinks(object, values);
      record.values = kept(values);
      return copy(record);
    },
    remove: async (object, id) => {
      find(object, id);
      const linked = Object.entries(model.data).reduce((count, [source, definition]) => {
        const links = Object.keys(definition.fields).filter(
          (key) => definition.fields[key]!.type === "link" && definition.fields[key]!.object === object,
        );
        return (
          count +
          (store.get(source) ?? []).filter((record) => links.some((key) => String(record.values[key]) === id)).length
        );
      }, 0);
      if (linked > 0)
        throw new Error(
          model.data[object]!.label + " is linked from " + linked + (linked === 1 ? " record" : " records") + ": it cannot be deleted.",
        );
      store.set(object, (store.get(object) ?? []).filter((record) => record.id !== id));
    },
    counts: async (object, field, query) => {
      const options = model.data[object]?.fields[field]?.options ?? [];
      const records = matching(object, query);
      return Object.fromEntries(
        options.map((option) => [option, records.filter((record) => record.values[field] === option).length]),
      );
    },
  };
}

const refusing: RecordsAdapter = {
  ...memoryRecords(project),
  create: async () => {
    throw new Error("The server refused the record.");
  },
};

// The requests template. The guide also shows the contact in the request's record, so that editing it offers the
// contacts in a select; the contact lists of the other specimens use a list component.
const requestsTemplate = validate(structuredClone(requests));
const requestsProject: Project = {
  ...requestsTemplate,
  components: {
    ...requestsTemplate.components,
    list: { type: "list", label: "List", editable: ["title"] },
  },
  screens: Object.fromEntries(
    Object.entries(requestsTemplate.screens).map(([id, screen]) => [
      id,
      {
        ...screen,
        blocks: screen.blocks.map((block) =>
          block.type === "browse"
            ? {
                ...block,
                detail: block.detail.map((member) =>
                  member.type === "record" && member.id === "request"
                    ? { ...member, fields: ["subject", "contact", ...member.fields.slice(1)] }
                    : member,
                ),
              }
            : block,
        ),
      },
    ]),
  ),
};

// Sixty contacts, more than one page of a list. The contact ids are made in this order: contact-1 to contact-60.
const first = ["Camille", "Noor", "Lucas", "Sofia", "Elias", "Mila", "Jonas", "Lina", "Arthur", "Zoé", "Hugo", "Inès"];
const last = ["Laurent", "Haddad", "Peeters", "Martin", "Janssens"];
const contacts = last.flatMap((family) =>
  first.map((given) => ({
    name: given + " " + family,
    email: (given + "." + family).toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "") + "@example.invalid",
  })),
);
const contactId = (name: string) => "contact-" + (contacts.findIndex((contact) => contact.name === name) + 1);
const requestSeed = (
  [
    ["Repair a fence", "Noor Haddad", "E-mail", "Closed"],
    ["Paint the hallway", "Lucas Peeters", "Form", "Converted"],
    ["New kitchen tiles", "Sofia Martin", "Form", "In progress"],
    ["Garden lighting", "Elias Janssens", "E-mail", "In progress"],
    ["Replace a window", "Mila Laurent", "Form", "New"],
    ["Fix a leaking roof", "Noor Haddad", "E-mail", "New"],
    ["Quote for a terrace", "Camille Laurent", "Form", "New"],
  ] as const
).map(([subject, contact, source, status]) => ({ subject, contact: contactId(contact), source, status }));
// The requests are made after the contacts: request-61 to request-67.
const requestId = (subject: string) =>
  "request-" + (contacts.length + requestSeed.findIndex((request) => request.subject === subject) + 1);
const messageSeed = [
  {
    request: requestId("Fix a leaking roof"),
    author: "Noor Haddad",
    direction: "In",
    body: "Water comes through the ceiling after rain.",
    date: "2026-11-20",
  },
  {
    request: requestId("Fix a leaking roof"),
    author: "Office",
    direction: "Out",
    body: "We can visit on Thursday morning.",
    date: "2026-11-21",
  },
];

// The requests app keeps its route in the address: `?screen=<id>&record=<id>`, as Page writes its links by default.
const requestsHref = (route: Route) => {
  const query = new URLSearchParams({ screen: route.screen });
  if (route.record !== undefined) query.set("record", route.record);
  return "?" + query.toString();
};
const addressRoute = (): Route => {
  const query = new URLSearchParams(location.search);
  const screen = query.get("screen");
  const record = query.get("record");
  if (screen === null) return { screen: Object.keys(requestsProject.screens)[0]! };
  return record === null ? { screen } : { screen, record };
};
function RequestsApp({ records }: { records: RecordsAdapter }) {
  const [route, setRoute] = useState(addressRoute);
  useEffect(() => {
    const follow = () => setRoute(addressRoute());
    addEventListener("popstate", follow);
    return () => removeEventListener("popstate", follow);
  }, []);
  return (
    <Page
      project={requestsProject}
      submit={submit}
      records={records}
      route={route}
      onNavigate={(next) => {
        setRoute(next);
        history.pushState(null, "", requestsHref(next));
      }}
    />
  );
}

// One list of contacts on its own screen, with its own title so that its table has a unique name.
const contactScreens = (title: string, screens: Project["screens"] = {}): Project => ({
  ...requestsProject,
  name: title,
  screens: {
    people: {
      label: "People",
      blocks: [
        {
          id: "people",
          type: "list",
          component: "list",
          title,
          object: "contact",
          columns: ["name", "email"],
          search: true,
          opens: "people",
        },
      ],
    },
    ...screens,
  },
});
// A host whose addresses are fragments: Page writes the links it is given.
const addressed = contactScreens("People by address", { notes: { label: "Notes", blocks: [] } });
// Its tabs need a name of their own: two navigations named "Screens" on one page cannot be told apart.
const addressedLabels: PageLabels = {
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
  screens: "Address screens",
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
const fragment = (route: Route) => "#" + route.screen + (route.record === undefined ? "" : "/" + route.record);
// A server that refuses the search "fail" and every page after the first.
const unsteady = contactScreens("Unsteady contacts");
function unsteadyRecords(): RecordsAdapter {
  const records = memoryRecords(unsteady, { contact: contacts });
  return {
    ...records,
    list: async (object, query) => {
      if (query?.q === "fail") throw new Error("The search failed.");
      if (query?.offset) throw new Error("The next page is not available.");
      return records.list(object, query);
    },
  };
}

// The requests screen alone, with a request whose contact no longer exists: seeded past the adapter's checks, as
// records written before a link was checked could be. Saving it is refused until another contact is chosen. This
// server cannot list contacts either: it refuses after a moment, so the contact field says its records are unavailable.
const lostProject: Project = {
  ...requestsProject,
  name: "Lost contact",
  screens: {
    requests: {
      ...requestsProject.screens.requests!,
      blocks: requestsProject.screens.requests!.blocks.map((block) =>
        block.type === "browse" ? { ...block, title: "Lost contact requests" } : block,
      ),
    },
  },
};

// Projects without screens, or with an empty one.
const noScreens: Project = { ...requestsTemplate, name: "Empty app", screens: {} };
const emptyScreen: Project = {
  ...requestsTemplate,
  name: "Empty screen",
  screens: { main: { label: "Main", blocks: [] } },
};

export function DataBlockSpecimens() {
  const records = useMemo(() => memoryRecords(project), []);
  const requestRecords = useMemo(
    () => memoryRecords(requestsProject, { contact: contacts, request: requestSeed, message: messageSeed }),
    [],
  );
  const addressedRecords = useMemo(() => memoryRecords(addressed, { contact: contacts }), []);
  const unsteadyAdapter = useMemo(unsteadyRecords, []);
  const lostRecords = useMemo((): RecordsAdapter => {
    const records = memoryRecords(lostProject, {
      request: [{ subject: "Repair the gate", contact: "contact-404", source: "Form", status: "New" }],
    });
    return {
      ...records,
      list: async (object, query) => {
        if (object !== "contact") return records.list(object, query);
        await new Promise((resolve) => setTimeout(resolve, 300));
        throw new Error("The contacts are not available.");
      },
    };
  }, []);
  return (
    <>
      <PageHead
        title="Record blocks"
        lead="Page renders the screens and the list, entry, browse, record and related blocks of a project against a records adapter. These specimens use the bookings and requests templates and an adapter that keeps its records in memory."
        editorial
      />
      <section aria-labelledby="data-blocks-heading">
        <h2 id="data-blocks-heading">Data blocks</h2>
        <Page project={project} submit={submit} records={records} />
      </section>
      <section aria-labelledby="requests-app-heading">
        <h2 id="requests-app-heading">Requests app</h2>
        <p>
          Two screens as tabs, each browsing records: choose one to see it beside the list, or in its place on a phone,
          with the records it links to and the records that link to it. The requests list filters by status with a count
          per status, the contacts list searches its text fields and shows 50 contacts at a time. Edit or delete the
          chosen record in place; a contact that requests link to cannot be deleted. This specimen keeps its screen and
          record in the address.
        </p>
        <RequestsApp records={requestRecords} />
      </section>
      <section aria-labelledby="addressed-heading">
        <h2 id="addressed-heading">App with its own addresses</h2>
        <p>
          By default, screen tabs and rows that open a record link to <code>?screen=&lt;id&gt;&amp;record=&lt;id&gt;</code>.
          This host passes <code>routeHref</code> to write fragments such as <code>#people</code> instead.
        </p>
        <Page
          project={addressed}
          submit={submit}
          records={addressedRecords}
          routeHref={fragment}
          labels={addressedLabels}
        />
      </section>
      <section aria-labelledby="unsteady-heading">
        <h2 id="unsteady-heading">Lists with a failing server</h2>
        <p>This server refuses the search “fail” and every page after the first.</p>
        <Page project={unsteady} submit={submit} records={unsteadyAdapter} />
      </section>
      <section aria-labelledby="lost-heading">
        <h2 id="lost-heading">Requests with a lost contact</h2>
        <p>
          This request links to a contact that no longer exists: its contact says so, and saving it is refused until
          another contact is chosen. This server cannot list contacts either, so the contact field says so when editing.
        </p>
        <Page project={lostProject} submit={submit} records={lostRecords} />
      </section>
      <section aria-labelledby="no-screens-heading">
        <h2 id="no-screens-heading">App without screens</h2>
        <Page project={noScreens} submit={submit} records={requestRecords} />
      </section>
      <section aria-labelledby="empty-screen-heading">
        <h2 id="empty-screen-heading">App with an empty screen</h2>
        <Page project={emptyScreen} submit={submit} records={requestRecords} />
      </section>
      <section aria-labelledby="data-blocks-refusing-heading">
        <h2 id="data-blocks-refusing-heading">Data blocks with a refusing server</h2>
        <Page project={refusingProject} submit={submit} records={refusing} />
      </section>
      <section aria-labelledby="data-blocks-none-heading">
        <h2 id="data-blocks-none-heading">Data blocks without records</h2>
        <Page project={project} submit={submit} />
      </section>
    </>
  );
}

createRoot(document.getElementById("ui-data-blocks")!).render(
  <DocumentLayout
    brand={siteBrand}
    status={siteStatus}
    navigationLabel="Documentation"
    skipLabel="Skip to content"
    links={siteLinks(docsPath("/components/ui-data-blocks.html"))}
    tools={<SiteTools />}
    aside={null}
  >
    <div id="specimens">
      <DataBlockSpecimens />
    </div>
  </DocumentLayout>,
);
