import { chromium, _electron } from "playwright";
import electron from "electron";
import assert from "node:assert/strict";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { closeVerifierStudio } from "./close-verifier-studio.mjs";

const directory = await mkdtemp(join(tmpdir(), "weave-callback-"));
const project = join(directory, "project");
const projectFile = join(project, "weave.json");
const actionFile = join(project, "src/request-callback.ts");
const fieldFile = join(project, "src/preferred-slot.ts");
const storage = join(directory, "site");
const artifacts = resolve("artifacts");
const key = randomUUID();
const requests = [];
let studio, browser, site, receiver, page, origin;

async function closeSite() {
  if (site && site.exitCode === null) {
    const exited = once(site, "exit");
    site.kill();
    await exited;
  }
  site = null;
}

async function startSite(trust) {
  site = spawn(process.execPath, ["apps/site/server.mjs"], {
    env: {
      ...process.env,
      PORT: "0",
      WEAVE_PROJECT: projectFile,
      WEAVE_SITE_STORAGE: storage,
      WEAVE_TRUST_PROJECT: trust ? "1" : "0",
      WEAVE_CONTACT_TOKEN: key,
      WEAVE_CONTACT_URL:
        "http://127.0.0.1:" + receiver.address().port + "/contact",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [line] = await Promise.race([
    once(site.stdout, "data"),
    once(site, "exit").then(([code]) => {
      throw Error("Site exited with " + code);
    }),
  ]);
  origin = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  await page.goto(origin + "/edit");
}

function button(target, name) {
  return target.getByRole("button", { name, exact: true });
}

function slot(target, name = "Preferred slot") {
  return target
    .frameLocator('iframe[title="Callback form · Custom field"]')
    .getByLabel(name);
}

async function fill(target, message) {
  await target.getByLabel("Name", { exact: true }).fill("Example callback");
  await target.getByLabel("Email address").fill("callback@example.invalid");
  await target.getByLabel("Message", { exact: true }).fill(message);
}

const callback = "Callback form";
const send = "Send the callback request";
const success = "Thank you, your callback request has been sent.";
const failure =
  "The callback request failed. Check the slot and try again.";

async function publish() {
  await button(page, "Publish this page").click();
  await page.getByText("Page published.", { exact: true }).waitFor();
  await page.goto(origin);
}

async function submit(message, value, fieldLabel = "Preferred slot") {
  await fill(page, message);
  if (value) await slot(page, fieldLabel).selectOption(value);
  await button(page, send).click();
}

try {
  await cp("templates/callback-request", project, { recursive: true });
  await mkdir(artifacts, { recursive: true });
  const originalAction = await readFile(actionFile, "utf8");
  const originalField = await readFile(fieldFile, "utf8");

  studio = await _electron.launch({
    executablePath: electron,
    args: [...(process.platform === "linux" ? ["--no-sandbox"] : []), "."],
  });
  await studio.evaluate(({ dialog }, directory) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [directory],
    });
    let count = 0;
    dialog.showMessageBox = async () => ({
      response: count++,
      checkboxChecked: false,
    });
  }, project);
  const win = await studio.firstWindow();
  win.setDefaultTimeout(15000);
  await win.emulateMedia({ colorScheme: "light" });
  await button(win, "Open project").click();
  await button(win, "Your request").click();
  await win
    .getByText("Custom field waiting for project code.")
    .waitFor();
  assert.equal(await win.locator("iframe").count(), 0);

  await button(win, callback).click();
  await win
    .getByLabel("Heading", { exact: true })
    .fill("Demonstration callback");
  await win.getByLabel("Button", { exact: true }).fill(send);
  await button(win, "Interactions").click();
  await win.getByLabel("Action to run").selectOption("contact.submit");
  await win.getByLabel("Action to run").selectOption("request.callback");
  await button(win, "Output Form submitted").click();
  await button(win, "Remove the selected connection").click();
  await button(win, "Input Check the slot and send").click();
  await win.getByText("Connections complete", { exact: true }).waitFor();
  await win
    .locator(".interaction-editor")
    .screenshot({ path: join(artifacts, "callback-studio.png") });
  await button(win, "Save draft").click();
  await win.getByText("Draft saved.", { exact: true }).waitFor();
  assert.equal(await readFile(actionFile, "utf8"), originalAction);
  assert.equal(await readFile(fieldFile, "utf8"), originalField);

  await button(win, "Load project code").click();
  await button(win, "Load project code").waitFor({ state: "visible" });
  await button(win, "Preview").click();
  assert.equal(await win.locator("iframe").count(), 0);
  await button(win, "Load project code").click();
  await win.getByText("Project code loaded.", { exact: true }).waitFor();
  // The added instance and the template instance share the field implementation.
  const instance = win.locator("section").filter({
    has: win.getByRole("heading", { name: "Demonstration callback" }),
  });
  await instance
    .frameLocator("iframe")
    .getByLabel("Preferred slot")
    .selectOption("morning");
  await fill(instance, "Local callback preview");
  await button(instance, send).click();
  await instance.getByText(success, { exact: true }).waitFor();
  await win.screenshot({ path: join(artifacts, "studio-preview.png") });
  await studio.close();
  studio = null;

  receiver = http
    .createServer(async (req, res) => {
      let body = "";
      for await (const chunk of req) body += chunk;
      if (
        req.url !== "/contact" ||
        req.headers.authorization !== "Bearer " + key
      ) {
        res.writeHead(401).end();
        return;
      }
      requests.push(JSON.parse(body));
      res.writeHead(201).end();
    })
    .listen(0, "127.0.0.1");
  await once(receiver, "listening");
  browser = await chromium.launch();
  page = await browser.newPage({
    viewport: { width: 1160, height: 900 },
    colorScheme: "light",
  });
  page.setDefaultTimeout(15000);
  await startSite(false);
  await button(page, callback + " · Demonstration callback").click();
  await button(page, "Save draft").click();
  await page.getByText("Draft saved.", { exact: true }).waitFor();
  await button(page, "Publish this page").click();
  await page.getByText(/Allow this project's code/).waitFor();
  await closeSite();

  await startSite(true);
  await publish();
  await submit("Invalid slot", "");
  await page.getByText(failure, { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Message", { exact: true }).inputValue(),
    "Invalid slot",
  );
  assert.equal(requests.length, 0);

  await submit("First publication", "morning");
  await page.getByText(success, { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Message", { exact: true }).inputValue(),
    "",
  );
  assert.equal(await slot(page).inputValue(), "");
  assert.match(requests[0].message, /^Callback slot: Morning/);
  await page.screenshot({
    path: join(artifacts, "callback-published.png"),
    fullPage: true,
  });

  await writeFile(
    actionFile,
    originalAction.replace(
      "if (!slot)",
      'if (!slot || fields.preferredSlot === "morning")',
    ),
  );
  await writeFile(
    fieldFile,
    originalField.replace("Preferred slot", "Callback slot"),
  );
  await page.reload();
  await submit("Version published before republication", "morning");
  await page.getByText(success, { exact: true }).waitFor();

  await page.goto(origin + "/edit");
  await publish();
  await submit(
    "Morning refused after republication",
    "morning",
    "Callback slot",
  );
  await page.getByText(failure, { exact: true }).waitFor();
  assert.equal(await slot(page, "Callback slot").inputValue(), "morning");
  assert.equal(
    await page.getByLabel("Message", { exact: true }).inputValue(),
    "Morning refused after republication",
  );
  await submit(
    "Afternoon after republication",
    "afternoon",
    "Callback slot",
  );
  await page.getByText(success, { exact: true }).waitFor();
  assert.equal(requests.length, 3);
  assert.deepEqual(
    requests.map(({ message }) => message.split("\n")[0]),
    [
      "Callback slot: Morning",
      "Callback slot: Morning",
      "Callback slot: Afternoon",
    ],
  );

  await writeFile(actionFile, "export const missingDefault = true;");
  await page.goto(origin + "/edit");
  await button(page, "Publish this page").click();
  await page.getByText(/Could not compile.*default export/).waitFor();
  await page.goto(origin);
  await slot(page, "Callback slot").waitFor();

  console.log(
    "Callback: project trust, Studio field and action binding, retained input, live publication and compiled snapshot passed.",
  );
} finally {
  await closeVerifierStudio(studio);
  if (browser) await browser.close();
  await closeSite();
  receiver?.close();
  await rm(directory, { force: true, recursive: true });
}
