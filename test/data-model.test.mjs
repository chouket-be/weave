import test from "node:test";
import assert from "node:assert/strict";
import {
  browseScreen,
  renderedBlocks,
  screenPlacements,
  validate,
  validatePublication,
} from "../packages/runtime/project.ts";
import {
  validateRecord,
  modelChangeIssue,
  recordTitle,
} from "../packages/runtime/data.ts";
import { readJson, readProject } from "../packages/runtime/files.mjs";

const template = "templates/bookings/weave.json";
const bookings = async () => structuredClone(await readProject(template));

test("a v3 project normalizes to v5 unchanged", async () => {
  const { screens, ...rest } = await readProject(
    "templates/contact-page/weave.json",
  );
  const v3 = { ...rest, version: 3, blocks: screens.main.blocks };
  delete v3.data;
  const project = validate(structuredClone(v3));
  assert.equal(project.version, 5);
  assert.deepEqual(project.data, {});
  assert.deepEqual(project.screens.main.blocks, v3.blocks);
  assert.deepEqual(project.flows, v3.flows);
  assert.deepEqual(project.groups, v3.groups);
});

test("a raw v2 project normalizes to v5 with empty data and groups", async () => {
  const v2 = await readJson("templates/contact-page/weave.json");
  assert.equal(v2.version, 2);
  assert.equal(v2.data, undefined);
  assert.equal(v2.groups, undefined);
  const project = validate(structuredClone(v2));
  assert.equal(project.version, 5);
  assert.deepEqual(project.data, {});
  assert.deepEqual(project.groups, {});
  assert.deepEqual(project.screens.main.blocks, v2.blocks);
  assert.deepEqual(project.flows, v2.flows);
});

test("a v4 project becomes one screen", async () => {
  for (const file of [template, "templates/contact-page/weave.json"]) {
    const raw = await readJson(file);
    const source =
      file === template ? raw : { ...raw, version: 3, groups: {} };
    const project = validate(structuredClone(source));
    assert.equal(project.version, 5);
    assert.deepEqual(Object.keys(project.screens), ["main"]);
    assert.equal(project.screens.main.label, source.name);
    assert.deepEqual(project.screens.main.blocks, source.blocks);
    assert.equal(project.blocks, undefined);
  }
  assert.equal(
    validate(await readJson(template)).screens.main.label,
    "Bookings",
  );
});

const withContacts = async () => {
  const project = await bookings();
  project.data.company = {
    label: "Company",
    fields: { name: { label: "Name", type: "text", required: true } },
  };
  project.data.contact = {
    label: "Contact",
    title: "name",
    fields: {
      name: { label: "Name", type: "text", required: true },
      company: { label: "Company", type: "link", object: "company" },
    },
  };
  return project;
};

test("link fields name an existing object", async () => {
  const project = await withContacts();
  assert.equal(validate(structuredClone(project)).data.contact.fields.company.object, "company");
  const missing = structuredClone(project);
  delete missing.data.contact.fields.company.object;
  assert.throws(() => validate(missing), /contact.*company/);
  const nobody = structuredClone(project);
  nobody.data.contact.fields.company.object = "nobody";
  assert.throws(() => validate(nobody), /nobody/);
  const removed = structuredClone(project);
  delete removed.data.company;
  assert.throws(() => validate(removed), /company/);
  const text = structuredClone(project);
  text.data.contact.fields.name.object = "company";
  assert.throws(() => validate(text), /contact.*name/);
});

test("an object title names one of its fields", async () => {
  const project = await withContacts();
  project.data.contact.title = "missing";
  assert.throws(() => validate(project), /Contact.*missing/);
});

test("screens are validated", async () => {
  const project = await bookings();
  project.screens.other = {
    label: "Other",
    blocks: [structuredClone(project.screens.main.blocks[0])],
  };
  assert.throws(() => validate(project), /duplicate/i);
  const upper = await bookings();
  upper.screens = { Main: upper.screens.main };
  assert.throws(() => validate(upper), /Main/);
  const empty = {
    version: 5,
    name: "Empty",
    actions: [],
    components: {},
    flows: {},
    groups: {},
    data: {},
    screens: {},
  };
  assert.deepEqual(validate(structuredClone(empty)), empty);
});

test("screenPlacements returns the blocks of one screen", async () => {
  const project = await bookings();
  assert.equal(screenPlacements(project, "main"), project.screens.main.blocks);
  assert.throws(() => screenPlacements(project, "nowhere"), /nowhere/);
});

test("recordTitle names a record", async () => {
  const { contact } = (await withContacts()).data;
  const created = "2026-12-08T09:30:12.000Z";
  assert.equal(
    recordTitle(contact, { values: { name: "A. Martin" }, created }),
    "A. Martin",
  );
  const { title, ...untitled } = contact;
  assert.equal(
    recordTitle(untitled, { values: { name: "A. Martin" }, created }),
    "2026-12-08 09:30",
  );
  assert.equal(recordTitle(contact, { values: {}, created }), "2026-12-08 09:30");
});

test("a link value is a non-empty string", async () => {
  const { contact } = (await withContacts()).data;
  assert.deepEqual(
    validateRecord(contact, { name: "A. Martin", company: "c1" }),
    { name: "A. Martin", company: "c1" },
  );
  assert.throws(
    () => validateRecord(contact, { name: "A. Martin", company: 3 }),
    /^Error: Company: /,
  );
  assert.deepEqual(
    validateRecord(contact, { name: "A. Martin", company: " " }),
    { name: "A. Martin" },
  );
});

test("publication ignores list and entry blocks", async () => {
  const project = await bookings();
  assert.equal(validatePublication(project), project);
});

test("the bookings template validates", async () => {
  const project = await bookings();
  const { fields } = project.data.booking;
  assert.deepEqual(Object.keys(fields), ["client", "date", "status"]);
  assert.deepEqual(fields.status.options, [
    "Pending",
    "Confirmed",
    "Cancelled",
  ]);
});

test("invalid data models are refused", async () => {
  const mutate = (change) => {
    const project = structuredClone(base);
    change(project);
    return project;
  };
  const base = await bookings();
  const fields = (p) => p.data.booking.fields;

  assert.throws(
    () =>
      validate(
        mutate((p) => {
          fields(p).Client = fields(p).client;
          delete fields(p).client;
        }),
      ),
    /booking.*Client/,
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          fields(p).client.type = "money";
        }),
      ),
    /booking.*client/,
  );
  assert.throws(() =>
    validate(
      mutate((p) => {
        delete fields(p).status.options;
      }),
    ),
  );
  assert.throws(() =>
    validate(
      mutate((p) => {
        fields(p).status.options = [];
      }),
    ),
  );
  assert.throws(() =>
    validate(
      mutate((p) => {
        fields(p).status.options = ["A", "A"];
      }),
    ),
  );
  assert.throws(() =>
    validate(
      mutate((p) => {
        fields(p).client.options = ["A"];
      }),
    ),
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.screens.main.blocks[0].columns = ["client", "missing"];
        }),
      ),
    /Bookings list/,
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.screens.main.blocks[1].object = "missing";
        }),
      ),
    /New booking/,
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.screens.main.blocks[1].fields = ["missing"];
        }),
      ),
    /New booking/,
  );
  for (const keys of [[], ["client", "client", "date", "status"]]) {
    assert.throws(
      () =>
        validate(
          mutate((p) => {
            p.screens.main.blocks[0].columns = keys;
          }),
        ),
      /^Error: Invalid data connection: Bookings list$/,
    );
    assert.throws(
      () =>
        validate(
          mutate((p) => {
            p.screens.main.blocks[1].fields = keys;
          }),
        ),
      /^Error: Invalid data connection: New booking$/,
    );
  }
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.screens.main.blocks[1].fields = ["date", "status"];
        }),
      ),
    /^Error: Invalid data connection: New booking · Client is required$/,
  );
  // A list may leave out a required field, and an entry an optional one.
  validate(
    mutate((p) => {
      p.screens.main.blocks[0].columns = ["date"];
      p.screens.main.blocks[1].fields = ["client", "date"];
    }),
  );
});

test("records are validated against their object", async () => {
  const { booking } = (await bookings()).data;
  const valid = { client: "A. Martin", date: "2026-12-12", status: "Pending" };
  assert.deepEqual(validateRecord(booking, valid), valid);
  assert.deepEqual(
    validateRecord(booking, {
      client: "A. Martin",
      date: "2026-12-12",
      status: "",
    }),
    { client: "A. Martin", date: "2026-12-12" },
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, extra: "x" }),
    /^Error: extra: unknown field/,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, client: 3 }),
    /^Error: Client: /,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, client: "" }),
    /^Error: Client: .*required/,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, client: " \t\n" }),
    /^Error: Client: .*required/,
  );
  assert.deepEqual(
    validateRecord(booking, { ...valid, client: "  A. Martin " }),
    { ...valid, client: "  A. Martin " },
  );
  assert.throws(
    () => validateRecord(booking, { date: "2026-12-12" }),
    /^Error: Client: .*required/,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, date: "12/12/2026" }),
    /^Error: Date: /,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, date: "2026-02-30" }),
    /^Error: Date: /,
  );
  assert.throws(
    () => validateRecord(booking, { ...valid, status: "Maybe" }),
    /^Error: Status: /,
  );
  assert.throws(
    () => validateRecord(booking, null),
    /values must be an object/,
  );
  assert.throws(() => validateRecord(booking, []), /values must be an object/);
  const proto = {
    label: "Proto",
    fields: { toString: { label: "Name", type: "text" } },
  };
  assert.deepEqual(validateRecord(proto, {}), {});
  const counter = {
    label: "Counter",
    fields: { n: { label: "Count", type: "number" } },
  };
  assert.deepEqual(validateRecord(counter, { n: "4.5" }), { n: 4.5 });
  assert.deepEqual(validateRecord(counter, { n: 2 }), { n: 2 });
  assert.throws(() => validateRecord(counter, { n: "abc" }), /^Error: Count: /);
  assert.throws(
    () => validateRecord(counter, { n: Infinity }),
    /^Error: Count: /,
  );
});

test("model changes keep stored records safe", async () => {
  const previous = await bookings();
  const next = structuredClone(previous);
  delete next.data.booking;
  assert.equal(
    modelChangeIssue(previous, next, { booking: 2 }),
    `${previous.data.booking.label} has records: it cannot be removed.`,
  );
  assert.equal(modelChangeIssue(previous, next, { booking: 0 }), null);
  assert.equal(modelChangeIssue(previous, next, {}), null);

  const retyped = structuredClone(previous);
  retyped.data.booking.fields.date.type = "text";
  assert.equal(
    modelChangeIssue(previous, retyped, { booking: 1 }),
    `${previous.data.booking.label} · ${previous.data.booking.fields.date.label} has records: its type cannot change.`,
  );
  assert.equal(modelChangeIssue(previous, retyped, { booking: 0 }), null);

  const linked = structuredClone(previous);
  linked.data.booking.fields.client = {
    ...linked.data.booking.fields.client,
    type: "link",
    object: "booking",
  };
  assert.equal(
    modelChangeIssue(previous, linked, { booking: 1 }),
    `${previous.data.booking.label} · ${previous.data.booking.fields.client.label} has records: its type cannot change.`,
  );
  assert.equal(
    modelChangeIssue(linked, previous, { booking: 1 }),
    `${previous.data.booking.label} · ${previous.data.booking.fields.client.label} has records: its type cannot change.`,
  );

  const trimmed = structuredClone(previous);
  delete trimmed.data.booking.fields.status;
  assert.equal(modelChangeIssue(previous, trimmed, { booking: 3 }), null);

  const relabelled = structuredClone(previous);
  relabelled.data.booking.label = "Reservation";
  relabelled.data.booking.fields.date.label = "Day";
  assert.equal(modelChangeIssue(previous, relabelled, { booking: 3 }), null);
});

test("a remembered field type holds while its object has records", async () => {
  const previous = await bookings();
  delete previous.data.booking.fields.status;
  const next = await bookings();
  next.data.booking.fields.status = { label: "State", type: "number" };
  const remembered = { booking: { status: "choice" } };
  assert.equal(
    modelChangeIssue(previous, next, { booking: 1 }, remembered),
    "Booking · State has records: its type cannot change.",
  );
  assert.equal(modelChangeIssue(previous, next, { booking: 0 }, remembered), null);
  assert.equal(modelChangeIssue(previous, next, { booking: 1 }), null);
  assert.equal(
    modelChangeIssue(previous, await bookings(), { booking: 1 }, remembered),
    null,
  );
  assert.equal(
    modelChangeIssue(previous, next, { booking: 1 }, { constructor: {} }),
    null,
  );
});

test("inherited keys are never read as data or counts", () => {
  const model = (data) => ({ data });
  const object = {
    label: "Thing",
    fields: { valueOf: { label: "V", type: "text" } },
  };
  const previous = model({ constructor: object });
  assert.equal(modelChangeIssue(previous, model({}), {}), null);
  assert.equal(
    modelChangeIssue(previous, model({}), { constructor: 1 }),
    "Thing has records: it cannot be removed.",
  );
  assert.equal(
    modelChangeIssue(previous, model({ constructor: object }), {}),
    null,
  );
  const next = model({ constructor: { ...object, fields: {} } });
  assert.equal(modelChangeIssue(previous, next, { constructor: 1 }), null);
});

const requestsFile = "templates/requests/weave.json";
const requests = async () => structuredClone(await readProject(requestsFile));

test("the requests template validates", async () => {
  const raw = await readJson(requestsFile);
  assert.equal(raw.version, 5);
  assert.equal(raw.name, "Requests");
  const project = validate(structuredClone(raw));
  assert.deepEqual(Object.keys(project.screens), ["requests", "contacts"]);
  assert.equal(project.screens.requests.label, "Requests");
  assert.equal(project.screens.contacts.label, "Contacts");
  assert.equal(browseScreen(project, "request"), "requests");
  assert.equal(browseScreen(project, "contact"), "contacts");
  assert.equal(browseScreen(project, "message"), undefined);
  assert.equal(project.data.contact.title, "name");
  assert.equal(project.data.request.title, "subject");
  assert.equal(project.data.message.title, undefined);
  assert.equal(project.data.request.fields.contact.object, "contact");
  assert.equal(project.data.message.fields.request.object, "request");

  const [browse] = project.screens.requests.blocks;
  assert.equal(browse.type, "browse");
  assert.equal(browse.filter, "status");
  assert.deepEqual(
    browse.detail.map((block) => [block.type, block.via ?? block.link]),
    [["record", undefined], ["record", "contact"], ["related", "request"], ["entry", "request"]],
  );
  const [contacts, newContact] = project.screens.contacts.blocks;
  assert.equal(contacts.search, true);
  assert.equal(contacts.detail[1].display, "table");
  assert.equal(newContact.type, "entry");
  assert.equal(newContact.title, "New contact");
});

test("detail blocks follow their object", async () => {
  const base = await requests();
  const refused = (change, message) => {
    const project = structuredClone(base);
    change(project);
    assert.throws(() => validate(project), message);
  };
  const requestDetail = (p) => p.screens.requests.blocks[0].detail;
  const contactDetail = (p) => p.screens.contacts.blocks[0].detail;

  // A detail holds only record, related, entry and text blocks.
  refused(
    (p) =>
      requestDetail(p).push({
        ...structuredClone(p.screens.contacts.blocks[0]),
        id: "nested",
        title: "Nested browse",
        detail: [],
      }),
    /Nested browse/,
  );
  // Block ids are unique across screens and details.
  refused(
    (p) => (requestDetail(p)[0].id = p.screens.contacts.blocks[1].id),
    /Duplicate block identifier/,
  );
  refused(
    (p) => (requestDetail(p)[0].id = contactDetail(p)[0].id),
    /Duplicate block identifier/,
  );
  // A record without via shows the browsed object.
  refused((p) => {
    requestDetail(p)[0].object = "contact";
    requestDetail(p)[0].fields = ["name"];
  }, /: Request\b/);
  // With via, the browsed object's field is a link to the record's object.
  refused((p) => (requestDetail(p)[1].via = "subject"), /: Contact\b/);
  refused((p) => (requestDetail(p)[1].via = "missing"), /: Contact\b/);
  // A related block's link points to the browsed object.
  refused((p) => (requestDetail(p)[2].link = "author"), /: Messages\b/);
  refused((p) => (contactDetail(p)[1].object = "message"), /: Contact requests\b/);
  refused((p) => (contactDetail(p)[1].display = "grid"), /: Contact requests\b/);
  // An entry with link fills a link to the browsed object.
  refused((p) => (requestDetail(p)[3].link = "body"), /: New message\b/);
  refused((p) => (contactDetail(p)[2].link = "subject"), /: New request\b/);
  // The link must point to the browsed object, even when it is not one of the fields.
  refused((p) => {
    contactDetail(p)[2].fields = ["subject", "status"];
    contactDetail(p)[2].link = "source";
  }, /^Error: Invalid data connection: New request$/);
  refused(
    (p) =>
      requestDetail(p).push({
        ...structuredClone(contactDetail(p)[2]),
        id: "follow-up",
        title: "Follow-up request",
      }),
    /^Error: Invalid data connection: Follow-up request$/,
  );
  // Outside a browse, record, related and entry.link are refused.
  refused(
    (p) => p.screens.contacts.blocks.push({ ...requestDetail(p)[0], id: "loose" }),
    /^Error: Invalid detail: Request · only inside a browse block$/,
  );
  refused(
    (p) => p.screens.contacts.blocks.push({ ...requestDetail(p)[2], id: "loose" }),
    /^Error: Invalid detail: Messages · only inside a browse block$/,
  );
  refused(
    (p) => (p.screens.contacts.blocks[1].link = "contact"),
    /^Error: Invalid detail: New contact · only inside a browse block$/,
  );
  // Without its link, the entry must list the required link field again.
  refused(
    (p) => delete requestDetail(p)[3].link,
    /New message · Request is required/,
  );
});

test("list options are checked", async () => {
  const base = await bookings();
  const list = (p) => p.screens.main.blocks[0];
  const accepted = structuredClone(base);
  Object.assign(list(accepted), {
    filter: "status",
    search: true,
    sort: { field: "created", direction: "desc" },
  });
  validate(accepted);
  list(accepted).sort = { field: "date", direction: "asc" };
  validate(accepted);

  for (const change of [
    { filter: "client" },
    { filter: "missing" },
    { search: "yes" },
    { sort: { field: "missing", direction: "asc" } },
    { sort: { field: "date", direction: "up" } },
    { opens: "nowhere" },
  ]) {
    const project = structuredClone(base);
    Object.assign(list(project), change);
    assert.throws(() => validate(project), /Bookings list/, JSON.stringify(change));
  }

  // A list opens its records on a screen that browses its object.
  const project = await requests();
  project.components.requestList = {
    type: "list",
    label: "Requests list",
    editable: ["title"],
  };
  const opening = {
    id: "open-requests",
    type: "list",
    component: "requestList",
    title: "Latest requests",
    object: "request",
    columns: ["subject"],
    opens: "requests",
  };
  project.screens.contacts.blocks.push(opening);
  validate(structuredClone(project));
  opening.opens = "contacts";
  assert.throws(() => validate(project), /Latest requests/);
  const browse = await requests();
  browse.screens.requests.blocks[0].filter = "subject";
  assert.throws(() => validate(browse), /: Requests$/);
});

test("a version 5 project drops a stray blocks key", async () => {
  const project = await requests();
  project.blocks = [];
  assert.equal(Object.hasOwn(validate(project), "blocks"), false);
});

test("a version 5 project needs well-formed screens", async () => {
  const { screens, ...rest } = await requests();
  assert.throws(() => validate(structuredClone(rest)), /^Error: Unknown project format\.$/);
  const label = await requests();
  label.screens.requests.label = 3;
  assert.throws(() => validate(label), /Invalid screen/);
  const blocks = await requests();
  blocks.screens.requests.blocks = {};
  assert.throws(() => validate(blocks), /Invalid screen/);
});

test("renderedBlocks follows screen order", async () => {
  const project = await bookings();
  const [list, entry] = project.screens.main.blocks;
  project.screens = {
    second: { label: "Second", blocks: [entry] },
    first: { label: "First", blocks: [list] },
  };
  assert.deepEqual(
    renderedBlocks(validate(project)).map((block) => block.id),
    [entry.id, list.id],
  );
});

test("an object title cannot name a link field", async () => {
  const project = await withContacts();
  project.data.contact.title = "company";
  assert.throws(() => validate(project), /^Error: Invalid title: Contact · company$/);
});

test("a link field keeps its target while its object has records", async () => {
  const previous = await withContacts();
  previous.data.other = {
    label: "Other",
    fields: { name: { label: "Name", type: "text" } },
  };
  const next = structuredClone(previous);
  next.data.contact.fields.company.object = "other";
  assert.equal(
    modelChangeIssue(previous, next, { contact: 1 }),
    "Contact · Company has records: its type cannot change.",
  );
  assert.equal(modelChangeIssue(previous, next, { contact: 0 }), null);
  assert.equal(modelChangeIssue(previous, next, {}), null);
});

test("a browse block cannot be composed", async () => {
  const project = await requests();
  const [browse] = project.screens.requests.blocks;
  project.groups.pair = {
    label: "Pair",
    blocks: [
      { ...structuredClone(browse), title: "Grouped browse" },
      structuredClone(project.screens.contacts.blocks[1]),
    ],
  };
  assert.throws(() => validate(project), /Grouped browse/);
});

test("a screen holds one browse block", async () => {
  const project = await requests();
  const [browse] = project.screens.requests.blocks;
  const second = structuredClone(browse);
  second.id = "requests-again";
  second.title = "Requests again";
  second.detail = [];
  project.screens.requests.blocks.push(second);
  assert.throws(
    () => validate(project),
    /^Error: Invalid screen: requests · one browse per screen$/,
  );
});

test("a link field cannot sort a list", async () => {
  const project = await requests();
  project.screens.requests.blocks[0].sort = { field: "contact", direction: "asc" };
  assert.throws(() => validate(project), /^Error: Invalid list options: /);
});

test("an entry link is not one of its fields", async () => {
  const project = await requests();
  project.screens.requests.blocks[0].detail[3].fields.push("request");
  assert.throws(() => validate(project), /: New message\b/);
});

test("renderedBlocks includes detail blocks after their browse block", async () => {
  const project = validate(await requests());
  assert.deepEqual(
    renderedBlocks(project).map((block) => block.id),
    [
      "requests",
      "request",
      "request-contact",
      "request-messages",
      "new-message",
      "contacts",
      "contact",
      "contact-requests",
      "new-request",
      "new-contact",
    ],
  );
  // Detail blocks hold no form: publication has nothing more to check.
  assert.equal(validatePublication(project), project);
});
