import test from "node:test";
import assert from "node:assert/strict";
import { validate, validatePublication } from "../packages/runtime/project.ts";
import { readJson, readProject } from "../packages/runtime/files.mjs";

const template = "templates/bookings/weave.json";
const bookings = async () =>
  structuredClone(await readProject(template));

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
  assert.deepEqual(fields.status.options, ["Pending", "Confirmed", "Cancelled"]);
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
    () => validate(mutate((p) => { fields(p).Client = fields(p).client; delete fields(p).client; })),
    /booking.*Client/,
  );
  assert.throws(
    () => validate(mutate((p) => { fields(p).client.type = "money"; })),
    /booking.*client/,
  );
  assert.throws(() => validate(mutate((p) => { delete fields(p).status.options; })));
  assert.throws(() => validate(mutate((p) => { fields(p).status.options = []; })));
  assert.throws(() => validate(mutate((p) => { fields(p).status.options = ["A", "A"]; })));
  assert.throws(() => validate(mutate((p) => { fields(p).client.options = ["A"]; })));
  assert.throws(
    () => validate(mutate((p) => { p.blocks[0].columns = ["client", "missing"]; })),
    /Bookings list/,
  );
  assert.throws(
    () => validate(mutate((p) => { p.blocks[1].object = "missing"; })),
    /New booking/,
  );
  assert.throws(
    () => validate(mutate((p) => { p.blocks[1].fields = ["missing"]; })),
    /New booking/,
  );
});
