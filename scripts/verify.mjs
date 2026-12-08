import { chromium, _electron } from "playwright";
import electron from "electron";
import { mkdtemp, mkdir, cp, rm, readFile, rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import { randomUUID } from "node:crypto";
import { closeVerifierStudio } from "./close-verifier-studio.mjs";

const directory = await mkdtemp(join(tmpdir(), "weave-qa-"));
const projectDir = join(directory, "project");
const projectFile = join(projectDir, "weave.json");
await cp("templates/contact-page", projectDir, { recursive: true });
const artifacts = resolve("artifacts");
await mkdir(artifacts, { recursive: true });
const args = process.platform === "linux" ? ["--no-sandbox"] : [];
let studio, browser, site, receiver;

async function setProjectPicker(folder) {
  await studio.evaluate(({ dialog }, dir) => {
    const pick = async () => {
      pick.calls++;
      return { canceled: !dir, filePaths: dir ? [dir] : [] };
    };
    pick.calls = 0;
    dialog.showOpenDialog = pick;
  }, folder);
}

async function openStudio() {
  studio = await _electron.launch({
    timeout: 25000,
    executablePath: electron,
    args: [...args, "."],
  });
  await setProjectPicker(projectDir);
  const win = await studio.firstWindow({ timeout: 20000 });
  win.setDefaultTimeout(15000);
  await win.getByRole("button", { name: "Open project" }).click();
  const formSection = win.getByRole("button", {
    name: "Your message",
    exact: true,
  });
  await formSection.click();
  assert.equal(await formSection.getAttribute("aria-pressed"), "true");
  await win.getByRole("button", { name: "Interactions", exact: true }).click();
  return win;
}

async function saveDraft(win) {
  await win.getByRole("button", { name: "Save draft" }).click();
  await win.getByText("Draft saved.", { exact: true }).waitFor();
}

async function closeStudio() {
  await studio.close();
  studio = null;
}

async function verifyMark(page, dark) {
  await page.waitForFunction((dark) => {
    const mark = document.querySelector(".studio-identity img");
    const file = mark?.currentSrc.split("/").pop();
    return (
      mark?.naturalWidth > 0 &&
      file.startsWith("weave-mark-") &&
      file.startsWith("weave-mark-dark-") === dark
    );
  }, dark);
}

async function verifyProjectOpening(win) {
  const secondDir = join(directory, "second-project");
  await cp("templates/callback-request", secondDir, { recursive: true });
  const readConfirmation = async () =>
    JSON.parse(await readFile(projectFile, "utf8")).flows.send.feedback
      .confirmation;
  const pickerCalls = () =>
    studio.evaluate(({ dialog }) => dialog.showOpenDialog.calls);
  const open = win.getByRole("button", { name: "Open project" });
  const confirm = win.getByRole("dialog", { name: "Open another project?" });
  const cancel = confirm.getByRole("button", { name: "Cancel" });
  const discard = confirm.getByRole("button", {
    name: "Open without saving",
  });
  const save = confirm.getByRole("button", { name: "Save and open" });
  const message = win.getByLabel("Confirmation message");
  const original = await message.inputValue();
  const edit = "Message changed in Studio.";
  await message.fill(edit);
  await setProjectPicker(null);

  await open.focus();
  await win.keyboard.press("Enter");
  await cancel.and(win.locator(":focus")).waitFor();
  for (const mode of ["light", "dark"]) {
    await win.emulateMedia({ colorScheme: mode });
    await win.screenshot({
      path: join(artifacts, "studio-project-confirm-" + mode + ".png"),
    });
  }
  await win.emulateMedia({ colorScheme: "light" });
  await win.keyboard.press("Escape");
  await confirm.waitFor({ state: "hidden" });
  await open.and(win.locator(":focus")).waitFor();
  await open.click();
  await cancel.click();
  await open.and(win.locator(":focus")).waitFor();
  assert.equal(await pickerCalls(), 0);

  await open.click();
  await discard.click();
  await confirm.waitFor({ state: "hidden" });
  assert.equal(await pickerCalls(), 1);
  assert.equal(await message.inputValue(), edit);
  assert.equal(await readConfirmation(), original);

  const movedDir = join(directory, "project-moved");
  await setProjectPicker(secondDir);
  await rename(projectDir, movedDir);
  try {
    await open.click();
    await save.click();
    await confirm
      .getByRole("alert")
      .getByText(
        "Could not save. Your changes are still here.",
      )
      .waitFor();
    assert.equal(await pickerCalls(), 0);
    await win.screenshot({
      path: join(artifacts, "studio-project-confirm-save-error.png"),
    });
  } finally {
    await rename(movedDir, projectDir);
  }

  await save.focus();
  await win.keyboard.press("Enter");
  await confirm.waitFor({ state: "hidden" });
  await win
    .locator(".studio-project-name")
    .and(win.getByText("Callback request", { exact: true }))
    .waitFor();
  assert.equal(await pickerCalls(), 1);
  assert.equal(await readConfirmation(), edit);

  await setProjectPicker(projectDir);
  await open.click();
  await win.getByRole("button", { name: "Your message", exact: true }).click();
  assert.equal(await message.inputValue(), edit);
  await message.fill(original);
  await saveDraft(win);
  console.log(
    "Studio: cancel and Escape restore focus, canceling the picker preserves edits, and retry after a save error saves before switching.",
  );
}

function fields(page) {
  return ["Name", "Email address", "Message"].map((name) =>
    page.getByLabel(name, { exact: true }),
  );
}

const values = ["Example", "contact@example.invalid", "Form test"];

async function fillForm(page) {
  const inputs = fields(page);
  for (const [index, input] of inputs.entries())
    await input.fill(values[index]);
}

async function assertFields(page, expected) {
  assert.deepEqual(
    await Promise.all(fields(page).map((field) => field.inputValue())),
    expected,
  );
}

function sendButton(page) {
  return page.getByRole("button", { name: "Send message" });
}

async function drag(page, source, target) {
  await page.mouse.move(source.x, source.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 12 });
  await page.mouse.up();
}

async function middle(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert.ok(box);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function verifyBlueprint(win) {
  const board = win.getByRole("region", { name: "Connection board" });
  const scene = board.locator(".flow-graph");
  const camera = () => scene.evaluate((node) => node.style.transform);
  await board.scrollIntoViewIfNeeded();
  const initial = await camera();
  await win.getByRole("button", { name: "Zoom in" }).click();
  assert.notEqual(await camera(), initial);
  await win.getByRole("button", { name: "Zoom out" }).click();
  await win.getByRole("button", { name: "Fit cards" }).click();
  await board.scrollIntoViewIfNeeded();
  const bounds = await board.boundingBox();
  const blank = { x: bounds.x + 8, y: bounds.y + 8 };
  const framed = await camera();
  await drag(win, blank, { x: blank.x + 28, y: blank.y + 18 });
  assert.notEqual(await camera(), framed);
  await win.getByRole("button", { name: "Fit cards" }).click();

  const handle = board.getByRole("button", {
    name: /Move card Send/,
  });
  const card = scene.locator('[data-flow-card="action"]');
  const wire = scene.locator('[data-wire="submitted"]');
  const originalWire = await wire.getAttribute("d");
  const center = await middle(handle);
  await drag(win, center, { x: center.x - 26, y: center.y + 12 });
  const dragged = await card.evaluate((node) => node.style.transform);
  assert.match(dragged, /^translate\(-[1-9]/);
  await handle.press("ArrowRight");
  const moved = await card.evaluate((node) => node.style.transform);
  assert.notEqual(moved, dragged);
  assert.notEqual(await wire.getAttribute("d"), originalWire);
  await saveDraft(win);
  const { action } = JSON.parse(await readFile(projectFile, "utf8")).flows.send
    .layout;
  assert.equal(moved, `translate(${action.x}px, ${action.y}px)`);
  await win.getByRole("button", { name: "Fit cards" }).click();
  await board.screenshot({ path: join(artifacts, "studio-blueprint.png") });
  return moved;
}

try {
  let win = await openStudio();
  await win.emulateMedia({ colorScheme: "light" });
  await win.getByText("Connections complete", { exact: true }).waitFor();
  await win.evaluate(() => document.fonts.ready);
  // Verify the Studio page fits the window and does not scroll at 1024×642
  const scrollHeight = await win.evaluate(() => document.documentElement.scrollHeight);
  const clientHeight = await win.evaluate(() => document.documentElement.clientHeight);
  if (scrollHeight > clientHeight) {
    throw new Error(`Page scrolls: scrollHeight=${scrollHeight}, clientHeight=${clientHeight}`);
  }
  await win.getByRole("button", { name: "Interface", exact: true }).click();
  await win.getByLabel("Heading", { exact: true }).waitFor();
  const list = win.locator(".placement-list");
  const rows = list.locator(".placement-row");
  const source = await middle(list.locator('[data-block-drag="Your message"]'));
  const target = await rows.first().boundingBox();
  await drag(win, source, { x: target.x + 20, y: target.y + 5 });
  const first = await rows.first().innerText();
  if (!/Your message/.test(first)) {
    const geometry = await win.evaluate(() => ({
      inner: [innerWidth, innerHeight],
      scroll: [scrollX, scrollY],
      rows: [...document.querySelectorAll(".placement-row")].map((row) => {
        const { x, y, width, height } = row.getBoundingClientRect();
        return [row.innerText.split("\n")[0], Math.round(x), Math.round(y), Math.round(width), Math.round(height)];
      }),
    }));
    console.error("Drag did not reorder.", JSON.stringify({ source, target, geometry }));
  }
  assert.match(first, /Your message/);
  const down = win.getByRole("button", { name: "Move down", exact: true });
  await down.press("Enter");
  assert.match(await rows.first().innerText(), /Contact us/);
  const studioTheme = win.getByRole("combobox", { name: "Theme" });
  await win.emulateMedia({ colorScheme: "dark" });
  await studioTheme.selectOption("light");
  await verifyMark(win, false);
  await win.screenshot({ path: join(artifacts, "studio-interface.png") });
  await win.emulateMedia({ colorScheme: "light" });
  await studioTheme.selectOption("dark");
  await verifyMark(win, true);
  await win.screenshot({ path: join(artifacts, "studio-interface-dark.png") });
  await studioTheme.selectOption("system");
  await win.getByRole("button", { name: "Interactions", exact: true }).click();
  await win.locator(".interaction-editor").screenshot({
    path: join(artifacts, "studio-interactions.png"),
  });
  const cardPosition = await verifyBlueprint(win);
  await verifyProjectOpening(win);

  await win.getByRole("button", { name: "Output Failure" }).click();
  await win
    .getByRole("button", { name: "Remove the selected connection" })
    .click();
  await win
    .getByRole("list", { name: "Connections to fix" })
    .getByText(/Send the request.*Failure/)
    .waitFor();
  await saveDraft(win);
  assert.equal(
    JSON.parse(await readFile(projectFile, "utf8")).flows.send.connections
      .failure,
    undefined,
  );
  await closeStudio();

  const key = randomUUID();
  let requests = 0;
  let deliveries = 0;
  let failNext = true;
  receiver = http
    .createServer(async (req, res) => {
      let body = "";
      for await (const chunk of req) body += chunk;
      const valid =
        req.url === "/contact" &&
        req.headers.authorization === "Bearer " + key &&
        JSON.parse(body).name === "Example";
      if (!valid) return res.writeHead(400).end();
      requests++;
      if (failNext) {
        failNext = false;
        return res.writeHead(503).end();
      }
      deliveries++;
      res.writeHead(201).end();
    })
    .listen(0, "127.0.0.1");
  await once(receiver, "listening");
  site = spawn(process.execPath, ["apps/site/server.mjs"], {
    env: {
      ...process.env,
      PORT: "0",
      WEAVE_SITE_STORAGE: directory,
      WEAVE_PROJECT: projectFile,
      WEAVE_CONTACT_URL:
        "http://127.0.0.1:" + receiver.address().port + "/contact",
      WEAVE_CONTACT_TOKEN: key,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [line] = await once(site.stdout, "data");
  const origin = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch();
  const page = await browser.newPage({ colorScheme: "dark" });
  const editor = origin + "/edit";
  const publish = page.getByRole("button", { name: "Publish this page" });
  await page.goto(editor);
  await verifyMark(page, true);
  const favicon = await page
    .locator('link[rel="icon"]')
    .evaluate((link) => link.href);
  assert.match(new URL(favicon).pathname, /\/weave-studio-icon-[^/]+\.svg$/);
  const editorIcon = await page.request.get(favicon);
  assert.ok(editorIcon.ok());
  assert.match(editorIcon.headers()["content-type"], /^image\/svg\+xml\b/);
  await page.emulateMedia({ colorScheme: "light" });
  await verifyMark(page, false);
  const siteCanvas = page.locator(".studio-stage .canvas");
  await drag(
    page,
    await middle(page.locator('[data-block-drag="Contact form"]')),
    await middle(siteCanvas),
  );
  await siteCanvas.getByRole("heading", { name: "Your message" }).waitFor();
  await drag(
    page,
    await middle(page.locator('[data-block-drag="Text"]')),
    await middle(siteCanvas.getByRole("heading", { name: "Your message" })),
  );
  const siteHeadings = siteCanvas.getByRole("heading", { level: 2 });
  assert.deepEqual(await siteHeadings.allTextContents(), [
    "Contact us",
    "Your message",
  ]);
  const intro = await middle(
    siteCanvas.locator('[data-block-drag="Contact us"]'),
  );
  const formCard = await siteCanvas
    .locator(".weave-placement")
    .filter({ has: page.getByRole("heading", { name: "Your message" }) })
    .boundingBox();
  await drag(page, intro, {
    x: formCard.x + 20,
    y: formCard.y + formCard.height / 2 + 12,
  });
  assert.deepEqual(await siteHeadings.allTextContents(), [
    "Your message",
    "Contact us",
  ]);
  await page
    .locator(".placement-list")
    .getByRole("button", { name: "Your message" })
    .click();
  assert.equal(
    await page
      .getByRole("button", { name: "Interactions", exact: true })
      .count(),
    0,
  );
  await publish.click();
  await page
    .getByRole("status")
    .filter({ hasText: /Your message.*Send the request.*Failure/ })
    .waitFor();
  await assert.rejects(readFile(join(directory, "published.json")), {
    code: "ENOENT",
  });

  win = await openStudio();
  await win.emulateMedia({ colorScheme: "light" });
  await win.getByText("Connections incomplete", { exact: true }).waitFor();
  await win.locator(".interaction-editor").screenshot({
    path: join(artifacts, "studio-interactions-draft.png"),
  });
  assert.equal(
    await win
      .locator('[data-flow-card="action"]')
      .evaluate((node) => node.style.transform),
    cardPosition,
  );
  const failure = win.getByRole("button", { name: "Output Failure" });
  await failure.focus();
  await win.keyboard.press("Enter");
  assert.equal(await failure.getAttribute("aria-pressed"), "true");
  const errorInput = "Input Show the error and keep the input";
  for (let tab = 0; tab < 7; tab++) {
    await win.keyboard.press("Tab");
    if ((await win.locator(":focus").getAttribute("aria-label")) === errorInput)
      break;
  }
  assert.equal(
    await win.locator(":focus").getAttribute("aria-label"),
    errorInput,
  );
  await win.keyboard.press("Space");
  await win.getByText("Connections complete", { exact: true }).waitFor();

  const confirmation = "Message received.";
  const error = "Sending failed. Check your connection and try again.";
  const simulate = win.getByRole("checkbox", { name: "Simulate a failure" });
  await win.getByLabel("Confirmation message").fill(confirmation);
  await saveDraft(win);
  await win.getByRole("button", { name: "Preview", exact: true }).click();
  const phonePreview = win.getByRole("switch", { name: "Phone preview" });
  const preview = win.locator(".studio-stage .canvas");
  const desktopWidth = (await preview.boundingBox()).width;
  assert.equal(await phonePreview.getAttribute("aria-checked"), "false");
  await phonePreview.focus();
  await win.keyboard.press("Space");
  const phoneCanvas = win.locator(".studio-stage .canvas.phone");
  await phoneCanvas.waitFor();
  assert.equal(await phonePreview.getAttribute("aria-checked"), "true");
  assert.ok((await phoneCanvas.boundingBox()).width < desktopWidth);
  await win.screenshot({ path: join(artifacts, "studio-phone-preview.png") });
  await win.getByText("Phone preview", { exact: true }).click();
  await phoneCanvas.waitFor({ state: "hidden" });
  assert.equal(await phonePreview.getAttribute("aria-checked"), "false");
  await fillForm(win);
  await simulate.check();
  await sendButton(win).click();
  const failureNotice = win.getByText(error, { exact: true });
  await failureNotice.waitFor();
  assert.equal(await failureNotice.getAttribute("data-tone"), "danger");
  await assertFields(win, values);
  await win.screenshot({ path: join(artifacts, "studio-preview-failure.png") });
  await simulate.uncheck();
  await sendButton(win).click();
  await win.getByText(confirmation, { exact: true }).waitFor();
  await assertFields(win, ["", "", ""]);
  await closeStudio();

  await page.getByLabel("Heading", { exact: true }).fill("Write to us");
  await publish.click();
  await page.getByText("Page published.", { exact: true }).waitFor();
  await page.screenshot({ path: join(artifacts, "site-editor.png") });
  const sitePhonePreview = page.getByRole("switch", {
    name: "Phone preview",
  });
  await sitePhonePreview.press("Space");
  assert.equal(await sitePhonePreview.getAttribute("aria-checked"), "true");
  await page.locator(".canvas.phone").waitFor();
  await page.goto(origin);
  await page
    .getByRole("heading", { name: "Write to us", exact: true })
    .waitFor();
  assert.equal(await page.locator('link[rel="icon"]').count(), 0);
  assert.deepEqual(
    await page.getByRole("heading", { level: 2 }).allTextContents(),
    ["Write to us", "Contact us"],
  );
  for (const width of [390, 1440])
    for (const colorScheme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      const [name, email] = await Promise.all(
        fields(page)
          .slice(0, 2)
          .map((field) => field.boundingBox()),
      );
      if (width === 390) {
        assert.ok(email.y > name.y, "contact fields stack on a phone");
      } else {
        assert.ok(
          email.x > name.x && Math.abs(email.y - name.y) < 2,
          "contact fields share a row on desktop",
        );
      }
      await page.screenshot({
        path: join(artifacts, "contact-" + width + "-" + colorScheme + ".png"),
      });
    }
  await fillForm(page);
  await sendButton(page).click();
  await page.getByText(error, { exact: true }).waitFor();
  await assertFields(page, values);
  await sendButton(page).dblclick();
  const successNotice = page.getByText(confirmation, { exact: true });
  await successNotice.waitFor();
  assert.equal(await successNotice.getAttribute("data-tone"), "success");
  await assertFields(page, ["", "", ""]);
  await page.screenshot({ path: join(artifacts, "site-publication.png") });
  assert.equal(requests, 2);
  assert.equal(deliveries, 1);

  win = await openStudio();
  await win.getByRole("button", { name: "Fit cards" }).click();
  const success = win.getByRole("button", { name: "Output Success" });
  const original = win.locator(
    '[data-wire="success"][data-destination="confirmation"]',
  );
  async function dragTo(input) {
    await win
      .getByRole("region", { name: "Connection board" })
      .scrollIntoViewIfNeeded();
    const target = win.locator(`[data-input="${input}"]`);
    await target.scrollIntoViewIfNeeded();
    const start = await middle(success);
    const box = await target.boundingBox();
    await drag(win, start, {
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
    });
  }
  await dragTo("action");
  assert.equal(await original.count(), 1);
  await dragTo("error");
  await win
    .locator('[data-wire="success"][data-destination="error"]')
    .waitFor();
  const rerouted = "Request handled. Your input is still here.";
  await win.getByLabel("Error message").fill(rerouted);
  await saveDraft(win);
  await win.emulateMedia({ colorScheme: "light" });
  await win.locator(".interaction-editor").screenshot({
    path: join(artifacts, "studio-interactions-rerouted.png"),
  });
  await win.getByRole("button", { name: "Preview", exact: true }).click();
  await fillForm(win);
  await sendButton(win).click();
  await win.getByText(rerouted, { exact: true }).waitFor();
  await assertFields(win, values);
  await closeStudio();

  assert.equal(
    (await (await page.request.get(origin + "/api/published")).json()).flows
      .send.connections.success,
    "confirmation",
  );
  await page.goto(editor);
  await publish.click();
  await page.getByText("Page published.", { exact: true }).waitFor();
  await page.goto(origin);
  await fillForm(page);
  await sendButton(page).click();
  await page.getByText(rerouted, { exact: true }).waitFor();
  await assertFields(page, values);
  assert.equal(requests, 3);
  assert.equal(deliveries, 2);

  console.log(
    "Studio: placement drag, camera controls, card persistence, keyboard reconnection, wire drag and both preview outcomes passed.",
  );
  console.log(
    "Site: placement drag and order published, incomplete publication rejected, server failure and retry verified, republished destination followed with Studio closed.",
  );
} finally {
  await closeVerifierStudio(studio);
  if (browser) await browser.close();
  if (site && site.exitCode === null) {
    const exited = once(site, "exit");
    site.kill();
    await exited;
  }
  receiver?.close();
  await rm(directory, { force: true, recursive: true });
}
