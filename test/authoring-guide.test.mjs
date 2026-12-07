import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import {
  compileEntries,
  componentEntries,
} from "../packages/runtime/extensions.mjs";
import { readProject, saveProject } from "../packages/runtime/files.mjs";
import { validatePublication } from "../packages/runtime/project.ts";

test("the documented field and action compile and validate the submission", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "weave-guide-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const guide = (
    await readFile(
      new URL("../docs/create-a-weave-component.md", import.meta.url),
      "utf8",
    )
  ).replaceAll("\r\n", "\n");
  const [fieldSource, actionSource] = [
    ...guide.matchAll(/^```ts\n([\s\S]*?)^```/gm),
  ].map(([, source]) => source);
  const [component, action] = [
    ...guide.matchAll(/^```json\n([\s\S]*?)^```/gm),
  ].map(([, json]) => JSON.parse(json));
  assert.ok(
    fieldSource && actionSource && component && action,
    "Expected the field, action and two project declarations in the guide.",
  );
  const project = await readProject(
    new URL("../templates/callback-request/weave.json", import.meta.url),
  );
  project.components.callbackForm = component;
  project.actions.push(action);
  project.flows.callback.action = action.id;
  const file = join(directory, "weave.json");
  await saveProject(file, validatePublication(project));

  for (const [entry, source] of [
    [component.field.entry, fieldSource],
    [action.entry, actionSource],
  ]) {
    const path = join(directory, entry);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source);
  }
  const compiled = await compileEntries(file, [
    ...componentEntries(project),
    [action.id, action.entry],
  ]);
  const fieldModule = await import(
    "data:text/javascript;base64," +
      Buffer.from(compiled.callbackForm).toString("base64")
  );
  const actionModule = await import(
    "data:text/javascript;base64," +
      Buffer.from(compiled[action.id]).toString("base64")
  );
  assert.equal(typeof fieldModule.default, "function");

  const fields = {
    name: "Test",
    email: "contact@example.invalid",
    message: "Test request",
  };
  const deliveries = [];
  const adapter = {
    deliverRequest: async (request) => {
      deliveries.push(request);
    },
  };
  await assert.rejects(
    actionModule.default(fields, adapter),
    /Choose a topic/,
  );
  assert.equal(deliveries.length, 0);
  await actionModule.default(
    { ...fields, [component.field.name]: "quote" },
    adapter,
  );
  assert.deepEqual(deliveries, [
    { ...fields, message: "Topic: Quote\n\nTest request" },
  ]);
});
