import { chromium, _electron } from "playwright";
import electron from "electron";
import assert from "node:assert/strict";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { closeVerifierStudio } from "./close-verifier-studio.mjs";

const directory = await mkdtemp(join(tmpdir(), "weave-composition-"));
const project = join(directory, "project");
const projectFile = join(project, "weave.json");
const artifacts = resolve("artifacts");
const group = "Callback block";
const variant = "Evening callback variant";
const key = randomUUID();
const requests = [];
let studio, browser, server, receiver;

function button(page, name) {
  return page.getByRole("button", { name, exact: true });
}

async function startStudio({ first = false } = {}) {
  studio = await _electron.launch({
    executablePath: electron,
    args: [
      ...(process.platform === "linux" ? ["--no-sandbox"] : []),
      "--user-data-dir=" + join(directory, "studio-profile"),
      ".",
    ],
  });
  await studio.evaluate(({ dialog }, directory) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [directory],
    });
    dialog.showMessageBox = async () => ({ response: 1 });
  }, project);
  const win = await studio.firstWindow();
  win.setDefaultTimeout(15000);
  await win.emulateMedia({ colorScheme: "light" });
  await win.getByRole("heading", { name: "Open a Weave project" }).waitFor();
  assert.ok(
    await win
      .locator(".studio-identity img")
      .evaluate((image) => image.complete && image.naturalWidth > 0),
  );
  if (first) {
    await win.evaluate(() => document.fonts.ready);
    await win.screenshot({
      path: join(artifacts, "studio-open-project.png"),
    });
  }
  await button(win, "Open project").focus();
  await win.keyboard.press("Enter");
  return win;
}

async function save(win) {
  await button(win, "Save draft").click();
  await win.getByText("Draft saved.", { exact: true }).waitFor();
}

async function closeStudio() {
  await studio.close();
  studio = null;
}

async function submit(page, text, send, confirmation) {
  await page.getByLabel("Name", { exact: true }).fill("Example composition");
  await page.getByLabel("Email address").fill("composition@example.invalid");
  await page.getByLabel("Message", { exact: true }).fill(text);
  await page
    .frameLocator("iframe")
    .getByLabel("Preferred slot")
    .selectOption("morning");
  await button(page, send).click();
  await page.getByText(confirmation, { exact: true }).waitFor();
}

try {
  await cp("templates/callback-request", project, { recursive: true });
  await mkdir(artifacts, { recursive: true });
  const actionFile = join(project, "src/request-callback.ts");
  const original = await readFile(actionFile, "utf8");

  let win = await startStudio({ first: true });
  await button(win, "Compose a block").click();
  await win
    .getByRole("checkbox", { name: "Request a callback", exact: true })
    .check();
  await win
    .getByRole("checkbox", { name: "Your request", exact: true })
    .check();
  await win.getByLabel("Composed block name").fill(group);
  await button(win, "Group the sections").click();
  await win.getByText(/Instances in the project.*1/).waitFor();
  await button(win, group).last().click();
  await win.getByText(/Instances in the project.*2/).waitFor();
  await win
    .getByRole("complementary", { name: "Project sections" })
    .waitFor();
  await win
    .getByRole("complementary", { name: "Inspector" })
    .getByLabel("Block section")
    .waitFor();
  await button(win, "Load project code").click();
  await win.getByText("Project code loaded.", { exact: true }).waitFor();
  await win
    .frameLocator("iframe")
    .last()
    .getByLabel("Preferred slot")
    .waitFor();
  await win.evaluate(() => document.fonts.ready);
  await win.screenshot({
    path: join(artifacts, "studio-workspace-light.png"),
  });
  await win.locator("#block-inspector").screenshot({
    path: join(artifacts, "composition-studio.png"),
  });
  await save(win);
  await closeStudio();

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
  server = spawn(process.execPath, ["apps/site/server.mjs"], {
    env: {
      ...process.env,
      PORT: "0",
      WEAVE_PROJECT: projectFile,
      WEAVE_SITE_STORAGE: join(directory, "site"),
      WEAVE_TRUST_PROJECT: "1",
      WEAVE_CONTACT_TOKEN: key,
      WEAVE_CONTACT_URL:
        "http://127.0.0.1:" + receiver.address().port + "/contact",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [line] = await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(([code]) => {
      throw Error("Site exited with " + code);
    }),
  ]);
  const origin = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1180, height: 900 },
    colorScheme: "light",
  });
  page.setDefaultTimeout(15000);
  const editor = (slug) => origin + "/edit?page=" + slug;
  const publish = button(page, "Publish this page");

  async function publishPage() {
    await publish.click();
    await page.getByText("Page published.", { exact: true }).waitFor();
  }

  for (const slug of ["callback-a", "callback-b"]) {
    await page.goto(origin + "/edit");
    await page.getByLabel("New page address").fill(slug);
    await button(page, "Create the page").click();
    await page.waitForURL(editor(slug));
    await button(page, group).click();
    await publishPage();
    await page.goto(origin + "/" + slug);
    await page
      .getByRole("heading", { name: "Request a callback", exact: true })
      .waitFor();
    await page.frameLocator("iframe").getByLabel("Preferred slot").waitFor();
  }

  await page.goto(editor("callback-a"));
  await button(page, group).first().click();
  await page
    .getByText(/Pages published with this block.*callback-a, callback-b/)
    .waitFor();
  await page.getByLabel("Page to edit").selectOption("callback-b");
  await page.waitForURL(editor("callback-b"));

  win = await startStudio();
  await button(win, group).nth(1).click();
  await win.getByLabel("Detached variant name").fill(variant);
  await button(win, "Detach this block").click();
  await win.getByText(/Instances in the project.*1/).waitFor();
  await win.getByLabel("Heading", { exact: true }).fill("Evening callback");
  await win.getByLabel("Block section").selectOption("callback");
  await button(win, "Interactions").click();
  await win
    .getByLabel("Confirmation message")
    .fill("Your evening request has been sent.");
  await button(win, "Output Failure").click();
  await button(win, "Remove the selected connection").click();
  await save(win);

  await page.reload();
  await button(page, group).first().click();
  await page.getByLabel("Block variant").selectOption({ label: variant });
  await publish.click();
  await page
    .getByRole("status")
    .filter({ hasText: /Your request.*Failure/ })
    .waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.goto(origin + "/callback-b");
  await page
    .getByRole("heading", { name: "Request a callback", exact: true })
    .waitFor();

  await button(win, "Input Show the error and keep the input").click();
  await win.getByText("Connections complete", { exact: true }).waitFor();
  await win.getByLabel("Theme", { exact: true }).selectOption("dark");
  assert.equal(await win.locator("html").getAttribute("data-theme"), "dark");
  await save(win);
  await win.locator(".studio-stage").evaluate((stage) => stage.scrollTo(0, 0));
  await win
    .locator(".studio-inspector")
    .evaluate((panel) => panel.scrollTo(0, 0));
  await win.screenshot({
    path: join(artifacts, "studio-workspace-dark.png"),
  });
  assert.equal(await readFile(actionFile, "utf8"), original);
  await closeStudio();

  await page.goto(editor("callback-b"));
  await button(page, group).first().click();
  await page.getByLabel("Block variant").selectOption({ label: variant });
  await page.getByLabel("Block section").selectOption("callback");
  await page
    .getByLabel("Button", { exact: true })
    .fill("Send my evening request");
  await publishPage();
  await page.frameLocator("iframe").getByLabel("Preferred slot").waitFor();
  await page.screenshot({
    path: join(artifacts, "composition-site.png"),
    fullPage: true,
  });

  await page.goto(editor("callback-a"));
  await publishPage();
  await page.goto(origin + "/callback-a");
  await page
    .getByRole("heading", { name: "Request a callback", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("heading", { name: "Evening callback" }).count(),
    0,
  );
  await submit(
    page,
    "Original page",
    "Request a callback",
    "Thank you, your callback request has been sent.",
  );
  await page.goto(origin + "/callback-b");
  await page
    .getByRole("heading", { name: "Evening callback", exact: true })
    .waitFor();
  await submit(
    page,
    "Evening page",
    "Send my evening request",
    "Your evening request has been sent.",
  );
  assert.deepEqual(
    requests.map(({ message }) => message),
    [
      "Callback slot: Morning\n\nOriginal page",
      "Callback slot: Morning\n\nEvening page",
    ],
  );
  await page.screenshot({
    path: join(artifacts, "composition-published.png"),
    fullPage: true,
  });
  console.log(
    "Composition: shared block on two pages, detached fields and flow, rejected broken publication and two callback deliveries passed.",
  );
} finally {
  await closeVerifierStudio(studio);
  if (browser) await browser.close();
  if (server && server.exitCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
  receiver?.close();
  await rm(directory, { force: true, recursive: true });
}
