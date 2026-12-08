import test from "node:test";
import assert from "node:assert/strict";
import { validate, validatePublication } from "../packages/runtime/project.ts";
import { validateRecord, modelChangeIssue } from "../packages/runtime/data.ts";
import { readJson, readProject } from "../packages/runtime/files.mjs";

const template = "templates/bookings/weave.json";
const bookings = async () => structuredClone(await readProject(template));

test("a v3 project normalizes to v4 unchanged", async () => {
  const v3 = {
    ...(await readProject("templates/contact-page/weave.json")),
    version: 3,
  };
  delete v3.data;
  const project = validate(structuredClone(v3));
  assert.equal(project.version, 4);
  assert.deepEqual(project.data, {});
  assert.deepEqual(project.blocks, v3.blocks);
  assert.deepEqual(project.flows, v3.flows);
  assert.deepEqual(project.groups, v3.groups);
});

test("a raw v2 project normalizes to v4 with empty data and groups", async () => {
  const v2 = await readJson("templates/contact-page/weave.json");
  assert.equal(v2.version, 2);
  assert.equal(v2.data, undefined);
  assert.equal(v2.groups, undefined);
  const project = validate(structuredClone(v2));
  assert.equal(project.version, 4);
  assert.deepEqual(project.data, {});
  assert.deepEqual(project.groups, {});
  assert.deepEqual(project.blocks, v2.blocks);
  assert.deepEqual(project.flows, v2.flows);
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
          p.blocks[0].columns = ["client", "missing"];
        }),
      ),
    /Bookings list/,
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.blocks[1].object = "missing";
        }),
      ),
    /New booking/,
  );
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.blocks[1].fields = ["missing"];
        }),
      ),
    /New booking/,
  );
  for (const keys of [[], ["client", "client", "date", "status"]]) {
    assert.throws(
      () =>
        validate(
          mutate((p) => {
            p.blocks[0].columns = keys;
          }),
        ),
      /^Error: Invalid data connection: Bookings list$/,
    );
    assert.throws(
      () =>
        validate(
          mutate((p) => {
            p.blocks[1].fields = keys;
          }),
        ),
      /^Error: Invalid data connection: New booking$/,
    );
  }
  assert.throws(
    () =>
      validate(
        mutate((p) => {
          p.blocks[1].fields = ["date", "status"];
        }),
      ),
    /^Error: Invalid data connection: New booking · Client is required$/,
  );
  // A list may leave out a required field, and an entry an optional one.
  validate(
    mutate((p) => {
      p.blocks[0].columns = ["date"];
      p.blocks[1].fields = ["client", "date"];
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
