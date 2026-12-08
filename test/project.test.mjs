import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  renderedBlocks,
  validate,
  validatePublication,
} from "../packages/runtime/project.ts";
import { composeBlocks, detachGroup } from "../packages/runtime/composition.ts";
import { executeFlow } from "../packages/runtime/interaction.ts";
import { readProject, saveProject } from "../packages/runtime/files.mjs";

const starter = await readProject("templates/contact-page/weave.json");

test("invalid references and incompatible connections report the owner", () => {
  const broken = structuredClone(starter);
  broken.flows.send.action = "missing";
  assert.throws(() => validate(broken), /send/);
  broken.flows = structuredClone(starter.flows);
  broken.flows.send.connections.success = "action";
  assert.throws(() => validate(broken), /send/);
  broken.flows = starter.flows;
  broken.screens.main.blocks[1].flow = "missing";
  assert.throws(() => validate(broken), /contact/);
});

test("incomplete routes are valid drafts but block publication and execution", async () => {
  const draft = structuredClone(starter);
  const flow = draft.flows.send;
  delete flow.connections.failure;
  assert.equal(validate(draft), draft);
  assert.throws(
    () => validatePublication(draft),
    /Your message.*Send the request.*Failure/,
  );
  let sent = false;
  await assert.rejects(
    executeFlow(flow, async () => {
      sent = true;
    }),
    /Failure/,
  );
  assert.equal(sent, false);
});

test("execution follows the saved destinations for both action outcomes", async () => {
  const flow = structuredClone(starter.flows.send);
  flow.connections.success = "error";
  flow.connections.failure = "confirmation";
  const executed = [];
  assert.deepEqual(
    await executeFlow(flow, async (action) => {
      executed.push(action);
    }),
    { message: flow.feedback.error, reset: false },
  );
  assert.deepEqual(executed, [flow.action]);
  assert.deepEqual(
    await executeFlow(flow, async () => {
      throw Error("Delivery failed");
    }),
    { message: flow.feedback.confirmation, reset: true },
  );
});

test("a v1 project retains shared flows and detached variants after migration and reopening", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "weave-project-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "weave.json");
  const source = 'export const label = "Message";';
  const custom = join(dir, "custom.ts");
  await writeFile(custom, source);
  const form = starter.screens.main.blocks[1];
  const legacy = {
    ...starter,
    version: 1,
    actions: ["contact.submit"],
    flows: {
      send: {
        action: "contact.submit",
        success: "Received",
        failure: "Shared failure",
      },
      variant: {
        action: "contact.submit",
        success: "Merci",
        failure: "Variant failure",
      },
    },
    blocks: [
      { ...form, id: "detached", flow: "variant" },
      ...starter.screens.main.blocks,
      { ...form, id: "linked" },
    ],
  };
  await writeFile(file, JSON.stringify(legacy));
  const project = await readProject(file);
  assert.equal(JSON.parse(await readFile(file, "utf8")).version, 1);
  assert.equal(project.version, 5);
  assert.deepEqual(project.screens.main.blocks, legacy.blocks);
  assert.deepEqual(project.flows.variant.feedback, {
    confirmation: "Merci",
    error: "Variant failure",
  });
  assert.deepEqual(project.flows.send.connections, {
    submitted: "action",
    success: "confirmation",
    failure: "error",
  });
  project.flows.send.feedback.confirmation = "Changed";
  delete project.flows.variant.connections.success;
  await saveProject(file, project);
  assert.deepEqual(await readProject(file), project);
  assert.equal(JSON.parse(await readFile(file, "utf8")).version, 5);
  await assert.rejects(
    saveProject(file, {
      ...project,
      screens: {
        main: {
          ...project.screens.main,
          blocks: [project.screens.main.blocks[0], project.screens.main.blocks[0]],
        },
      },
    }),
  );
  assert.deepEqual(await readProject(file), project);
  assert.equal(await readFile(custom, "utf8"), source);
});

test("project entry declarations use relative TypeScript paths and distinct form field names", async () => {
  const project = await readProject("templates/callback-request/weave.json");
  const invalidEntry = structuredClone(project);
  invalidEntry.actions.find((action) => action.entry).entry = "../other.ts";
  assert.throws(() => validate(invalidEntry), /Invalid project actions/);
  const invalidField = structuredClone(project);
  invalidField.components.callbackForm.field.name = "email";
  assert.throws(() => validate(invalidField), /callbackForm/);
  assert.equal(validatePublication(project), project);
});

test("v2 blocks compose in order, and detaching forks their interaction", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "weave-composition-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "weave.json");
  const source = JSON.parse(
    await readFile("templates/callback-request/weave.json", "utf8"),
  );
  assert.equal(source.version, 2);
  const project = validate(source);
  assert.deepEqual(project.screens.main.blocks, source.blocks);

  const first = composeBlocks(
    project,
    "main",
    new Set(["intro", "callback"]),
    "Callback block",
  );
  const second = { ...first, id: "second" };
  project.screens.main.blocks.push(second);
  const before = renderedBlocks(project);
  assert.deepEqual(
    before.map((block) => block.type),
    ["text", "form", "text", "form"],
  );
  assert.notEqual(before[1].id, before[3].id);
  assert.equal(before[1].flow, before[3].flow);

  project.flows.callback.layout = { action: { x: 54, y: -16 } };
  detachGroup(project, "main", second, "Evening callback");
  const variant = project.groups[second.group];
  variant.blocks[0].title = "In the evening";
  const variantFlow = variant.blocks[1].flow;
  assert.deepEqual(
    project.flows[variantFlow].layout,
    project.flows.callback.layout,
  );
  project.flows[variantFlow].layout.action.x = 150;
  assert.equal(project.flows.callback.layout.action.x, 54);
  delete project.flows[variantFlow].connections.failure;
  assert.equal(
    project.groups[first.group].blocks[0].title,
    source.blocks[0].title,
  );
  assert.equal(project.flows.callback.connections.failure, "error");
  assert.throws(() => validatePublication(project), /Your request.*Failure/);

  await saveProject(file, project);
  assert.deepEqual(await readProject(file), project);
});

test("detaching finds its placement by id", async () => {
  const project = await readProject("templates/callback-request/weave.json");
  const placement = composeBlocks(
    project,
    "main",
    new Set(["intro", "callback"]),
    "Callback block",
  );
  const original = placement.group;
  const copy = structuredClone(placement);
  detachGroup(project, "main", copy, "Evening callback");
  // The placement on the screen is the one detached, not the copy passed in.
  assert.notEqual(placement.group, original);
  assert.equal(project.groups[placement.group].label, "Evening callback");
  assert.equal(placement.title, "Evening callback");
  assert.throws(
    () => detachGroup(project, "main", { ...copy, id: "elsewhere" }, "Other"),
    /Unknown placement on screen main/,
  );
});

test("Site overrides apply only to exposed member properties", async () => {
  const project = await readProject("templates/callback-request/weave.json");
  const first = composeBlocks(
    project,
    "main",
    new Set(["intro", "callback"]),
    "Callback block",
  );
  first.overrides = { intro: { title: "Introduction of this page" } };
  assert.equal(
    renderedBlocks(validate(project))[0].title,
    "Introduction of this page",
  );
  assert.equal(
    project.groups[first.group].blocks[0].title,
    "Request a callback",
  );
  first.overrides.callback = { flow: "another" };
  assert.throws(() => validate(project), /Callback block.*callback/);
});

test("card layout is optional, validated and independent of execution", async () => {
  const project = structuredClone(starter);
  assert.equal(validate(project).flows.send.layout, undefined);
  const layout = { action: { x: 54, y: -16 } };
  project.flows.send.layout = layout;
  assert.deepEqual(validatePublication(project).flows.send.layout, layout);
  assert.equal(
    (await executeFlow(project.flows.send, async () => {})).reset,
    true,
  );
  project.flows.send.layout.action.y = Infinity;
  assert.throws(() => validate(project), /Invalid interaction: send/);
});
