// The running app end to end, in Chromium: the built server serves its browser client on a temp
// copy of the bookings template. Sign in, add a booking, restart the server on the same files and
// find the booking again; a lost session sends the visitor back to sign-in; a wrong token shows
// the server's error and no data; signing out shows sign-in again, also after a reload, and the
// records are no longer reachable. Run `npm run build:packages` first.
import { randomBytes } from "node:crypto";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "../packages/server/dist/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const screenshot = join(root, "artifacts", "server-app.png");
const csp = "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'";
const token = randomBytes(30).toString("base64url");

/** @param {boolean} condition @param {string} message */
function check(condition, message) {
  if (!condition) throw Error(message);
}

/** @param {import("playwright").Page} page */
async function signIn(page, secret) {
  await page.getByLabel("Access token").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function main() {
  const dir = await mkdtemp(join(tmpdir(), "weave-verify-server-"));
  const projectFile = join(dir, "weave.json");
  const dataFile = join(dir, "weave-data.sqlite");
  await cp(join(root, "templates/bookings/weave.json"), projectFile);
  let server = await startServer({ projectFile, dataFile, token });
  const browser = await chromium.launch();
  const open = async () => {
    const context = await browser.newContext();
    context.setDefaultTimeout(10000);
    return context.newPage();
  };
  try {
    const port = Number(new URL(server.url).port);
    const page = await open();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // Chromium logs every refused request; a 401 is the expected answer before sign-in.
      if (message.type() === "error" && !/status of 401/.test(message.text())) errors.push(message.text());
    });

    await page.goto(server.url);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    check(policy === csp, `unexpected Content-Security-Policy: ${policy}`);
    await signIn(page, token);

    const table = page.getByRole("table");
    await page.getByLabel("Client").fill("A. Martin");
    await page.getByLabel("Date").fill("2026-12-12");
    await page.getByLabel("Status").selectOption("Pending");
    await page.getByRole("button", { name: "Add booking" }).click();
    await page.getByText("Booking added.").waitFor();
    await table.getByRole("cell", { name: "A. Martin" }).waitFor();
    await table.getByRole("cell", { name: "Pending" }).waitFor();

    // Sessions live in the server process: after a restart the next request is refused.
    await server.close();
    server = await startServer({ projectFile, dataFile, token, port });
    await page.getByLabel("Client").fill("B. Lambert");
    await page.getByLabel("Date").fill("2026-12-13");
    await page.getByRole("button", { name: "Add booking" }).click();
    await page.getByLabel("Access token").waitFor();
    check((await page.getByText("B. Lambert").count()) === 0, "the refused booking is still shown");

    await signIn(page, token);
    await table.getByRole("cell", { name: "A. Martin" }).waitFor();
    await page.reload();
    await table.getByRole("cell", { name: "A. Martin" }).waitFor();
    check((await table.getByRole("cell", { name: "B. Lambert" }).count()) === 0, "a booking was saved without a session");
    await mkdir(join(root, "artifacts"), { recursive: true });
    await page.screenshot({ path: screenshot, fullPage: true });

    // Signing out ends the session: sign-in again, also after a reload, and the API refuses.
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByLabel("Access token").waitFor();
    check((await page.getByRole("table").count()) === 0, "a table is shown after signing out");
    await page.reload();
    await page.getByLabel("Access token").waitFor();
    check((await page.getByText("A. Martin").count()) === 0, "a record is shown after signing out");
    const status = await page.evaluate(async () => (await fetch("/api/records/booking")).status);
    check(status === 401, `the records answered ${status} after signing out`);

    // A visitor with a wrong token sees the server's error and no data.
    const stranger = await open();
    await stranger.goto(server.url);
    await signIn(stranger, "x".repeat(40));
    await stranger.getByRole("alert").filter({ hasText: "Wrong token." }).waitFor();
    check((await stranger.getByRole("table").count()) === 0, "a table is shown without a session");
    check((await stranger.getByText("A. Martin").count()) === 0, "a record is shown without a session");
    check((await stranger.getByLabel("Access token").count()) === 1, "the sign-in form is gone after a wrong token");
    check((await stranger.getByLabel("Access token").inputValue()) === "", "the refused token is still in the field");

    check(errors.length === 0, `browser errors:\n${errors.join("\n")}`);
    console.log(`verify-server passed (screenshot: ${screenshot})`);
  } finally {
    await browser.close();
    await server.close();
    await rm(dir, { recursive: true, force: true });
  }
}

await main().catch((error) => {
  console.error(`verify-server failed: ${error.message}`);
  process.exit(1);
});
