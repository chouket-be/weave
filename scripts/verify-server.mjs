// The running app end to end, in Chromium: the built server serves its browser client on a temp
// copy of the requests template. Sign in; add two contacts on Contacts and three requests from
// their detail; add two messages from a request's detail on Requests; filter the requests and read
// the count; open a request from a contact's history and edit its status; a contact with requests
// cannot be deleted, one without can; the address keeps the screen and the record through a
// reload, the history and a restart of the server; a project without screens says so. A lost
// session sends the visitor back to sign-in; a wrong token shows the server's error and no data;
// signing out shows sign-in again, also after a reload. Run `npm run build:packages` first.
import { randomBytes } from "node:crypto";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "../packages/server/dist/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const screenshot = join(root, "artifacts", "server-app.png");
const phoneScreenshot = join(root, "artifacts", "server-app-phone.png");
const csp = "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'";
const token = randomBytes(30).toString("base64url");

/** @param {boolean} condition @param {string} message */
function check(condition, message) {
  if (!condition) throw Error(message);
}

/**
 * Waits until `read` returns `expected`; fails with the last value read.
 * @param {() => unknown} read @param {unknown} expected @param {string} message
 */
async function until(read, expected, message, timeout = 10000) {
  const end = Date.now() + timeout;
  let value;
  while (Date.now() < end) {
    value = await read();
    if (value === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(value)}`);
}

/** @param {import("playwright").Page} page @param {string} secret */
async function signIn(page, secret) {
  await page.getByLabel("Access token").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** The card section whose heading is `name`. @param {import("playwright").Page} page @param {string} name */
const section = (page, name) =>
  page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name, exact: true }) });

/** @param {import("playwright").Page} page @param {string} name */
const screenTab = (page, name) =>
  page.getByRole("navigation", { name: "Screens" }).getByRole("link", { name, exact: true });

/** The `screen` and `record` of the page's address. @param {import("playwright").Page} page */
function route(page) {
  const params = new URL(page.url()).searchParams;
  return { screen: params.get("screen"), record: params.get("record") };
}

async function main() {
  const dir = await mkdtemp(join(tmpdir(), "weave-verify-server-"));
  const projectFile = join(dir, "weave.json");
  const dataFile = join(dir, "weave-data.sqlite");
  const emptyFile = join(dir, "empty.json");
  /** @type {Set<Awaited<ReturnType<typeof startServer>>>} */
  const servers = new Set();
  const start = async (/** @type {Parameters<typeof startServer>[0]} */ options) => {
    const server = await startServer(options);
    servers.add(server);
    return server;
  };
  /** @type {import("playwright").Browser | undefined} */
  let browser;
  try {
    await cp(join(root, "templates/requests/weave.json"), projectFile);
    await writeFile(
      emptyFile,
      JSON.stringify({ version: 5, name: "Empty", data: {}, components: {}, screens: {}, actions: [], flows: {}, groups: {} }),
    );
    let server = await start({ projectFile, dataFile, token });
    const launched = await chromium.launch();
    browser = launched;
    const errors = [];
    /** @param {{ viewport?: { width: number; height: number } }} [options] */
    const open = async (options = {}) => {
      const context = await launched.newContext(options);
      context.setDefaultTimeout(10000);
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        // Chromium logs every refused request: a 401 before sign-in and the 409 of a refused deletion are expected.
        if (message.type() === "error" && !/status of (401|409)/.test(message.text())) errors.push(message.text());
      });
      return page;
    };
    const port = Number(new URL(server.url).port);
    const page = await open();

    await page.goto(server.url);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    check(policy === csp, `unexpected Content-Security-Policy: ${policy}`);
    await signIn(page, token);
    await screenTab(page, "Requests").waitFor();
    check(
      (await screenTab(page, "Requests").getAttribute("aria-current")) === "page",
      "the first screen is not the current one",
    );

    // Contacts: two contacts, then three requests from their detail.
    await screenTab(page, "Contacts").click();
    await until(() => route(page).screen, "contacts", "the address does not follow the Contacts tab");
    const contacts = page.getByRole("table", { name: "Contacts", exact: true });
    const newContact = section(page, "New contact");
    for (const [name, email] of [
      ["A. Martin", "a.martin@example.com"],
      ["B. Lambert", "b.lambert@example.com"],
    ]) {
      await newContact.getByLabel("Name").fill(name);
      await newContact.getByLabel("Email").fill(email);
      await newContact.getByRole("button", { name: "Add contact" }).click();
      await contacts.getByRole("link", { name }).waitFor();
    }
    await newContact.getByText("Contact added.").waitFor();

    const contactRequests = page.getByRole("table", { name: "Contact requests" });
    /** @type {[string, string[][]][]} */
    const histories = [
      [
        "A. Martin",
        [
          ["Website redesign", "Form", "New"],
          ["Logo update", "E-mail", "In progress"],
        ],
      ],
      ["B. Lambert", [["Hosting question", "E-mail", "New"]]],
    ];
    for (const [contact, requests] of histories) {
      await contacts.getByRole("link", { name: contact }).click();
      await until(() => route(page).record !== null, true, "the address does not follow the chosen contact");
      await section(page, "Contact details").getByText(contact).waitFor();
      const newRequest = section(page, "New request");
      for (const [subject, source, status] of requests) {
        await newRequest.getByLabel("Subject").fill(subject);
        await newRequest.getByLabel("Source").selectOption(source);
        await newRequest.getByLabel("Status").selectOption(status);
        await newRequest.getByRole("button", { name: "Add request" }).click();
        await contactRequests.getByRole("link", { name: subject }).waitFor();
      }
      await until(
        () => contactRequests.getByRole("link").count(),
        requests.length,
        `${contact}'s history does not hold their requests`,
      );
    }

    // Requests: two messages from a request's detail.
    await screenTab(page, "Requests").click();
    const requests = page.getByRole("table", { name: "Requests", exact: true });
    await until(() => requests.getByRole("link").count(), 3, "the requests are not all listed");
    await requests.getByRole("row", { name: /Hosting question/ }).getByText("B. Lambert").waitFor();
    await requests.getByRole("link", { name: "Website redesign" }).click();
    await until(() => route(page).screen, "requests", "the address left the Requests screen");
    const redesign = String(route(page).record);
    await section(page, "Contact").getByRole("link", { name: "A. Martin" }).waitFor();
    const newMessage = section(page, "New message");
    const messages = page.getByRole("list", { name: "Messages" });
    for (const [author, direction, body, date] of [
      ["A. Martin", "In", "Could the new site go live in March?", "2026-12-10"],
      ["Studio", "Out", "Yes, we can plan it for March.", "2026-12-11"],
    ]) {
      await newMessage.getByLabel("Author").fill(author);
      await newMessage.getByLabel("Direction").selectOption(direction);
      await newMessage.getByLabel("Body").fill(body);
      await newMessage.getByLabel("Date").fill(date);
      await newMessage.getByRole("button", { name: "Add message" }).click();
      await messages.getByText(body).waitFor();
    }
    await until(() => messages.getByRole("listitem").count(), 2, "the messages are not both shown");
    await newMessage.getByText("Message added.").waitFor();

    // The status filter counts its records and narrows the list.
    const filter = page.getByRole("group", { name: "Status" });
    const newChip = filter.getByRole("button", { name: /^New\b/ });
    await until(() => newChip.locator(".ck-ui-filters__count").textContent(), "2", "the New count");
    await newChip.click();
    await until(() => requests.getByRole("link").count(), 2, "the New filter does not narrow the list");
    check((await requests.getByRole("link", { name: "Logo update" }).count()) === 0, "a request in progress is listed under New");
    await filter.getByRole("button", { name: "All" }).click();
    await until(() => requests.getByRole("link").count(), 3, "All does not list every request");

    // A request opened from a contact's history, its status edited.
    await screenTab(page, "Contacts").click();
    await contacts.getByRole("link", { name: "A. Martin" }).click();
    await contactRequests.getByRole("link", { name: "Logo update" }).click();
    await until(() => route(page).screen, "requests", "a contact's request does not open on Requests");
    const logo = String(route(page).record);
    const request = section(page, "Request");
    await request.getByText("Logo update").waitFor();
    await request.getByRole("button", { name: "Edit" }).click();
    await request.getByLabel("Status").selectOption("Converted");
    await request.getByRole("button", { name: "Save" }).click();
    await request.getByRole("button", { name: "Edit" }).waitFor();
    await request.getByText("Converted").waitFor();
    await until(() => filter.getByRole("button", { name: /^Converted\b/ }).locator(".ck-ui-filters__count").textContent(), "1", "the Converted count");

    // The history: back to the contact, forward to the request.
    await page.goBack();
    await until(() => route(page).screen, "contacts", "back does not return to Contacts");
    await section(page, "Contact details").getByText("A. Martin").waitFor();
    await page.goForward();
    await until(() => route(page).record, logo, "forward does not return to the request");
    await section(page, "Request").getByText("Converted").waitFor();

    // A contact with requests cannot be deleted; one without can.
    await screenTab(page, "Contacts").click();
    await contacts.getByRole("link", { name: "A. Martin" }).click();
    const details = section(page, "Contact details");
    await details.getByText("A. Martin").waitFor();
    await details.getByRole("button", { name: "Delete" }).click();
    await details.getByRole("group").getByRole("button", { name: "Delete" }).click();
    await details.getByText("Contact is linked from 2 records: it cannot be deleted.").waitFor();
    check((await contacts.getByRole("link", { name: "A. Martin" }).count()) === 1, "the refused contact left the list");

    await newContact.getByLabel("Name").fill("C. Dupont");
    await newContact.getByLabel("Email").fill("c.dupont@example.com");
    await newContact.getByRole("button", { name: "Add contact" }).click();
    await contacts.getByRole("link", { name: "C. Dupont" }).waitFor();
    await page.getByLabel("Search").fill("Dupont");
    await until(() => contacts.getByRole("link").count(), 1, "the search does not narrow the contacts");
    await contacts.getByRole("link", { name: "C. Dupont" }).click();
    await details.getByText("C. Dupont").waitFor();
    await details.getByRole("button", { name: "Delete" }).click();
    await details.getByRole("group").getByRole("button", { name: "Delete" }).click();
    await until(() => route(page).record, null, "the deleted contact is still the address");
    await until(() => contacts.getByRole("link").count(), 0, "the deleted contact is still listed");
    await page.getByLabel("Search").fill("");
    await until(() => contacts.getByRole("link").count(), 2, "the contacts after the deletion");

    // A reload on a record's address lands on it; an unknown screen falls back to the first.
    const logoAddress = `${server.url}?screen=requests&record=${encodeURIComponent(logo)}`;
    await page.goto(logoAddress);
    await section(page, "Request").getByText("Converted").waitFor();
    await page.reload();
    await section(page, "Request").getByText("Logo update").waitFor();
    await section(page, "Contact").getByRole("link", { name: "A. Martin" }).waitFor();
    await page.goto(`${server.url}?screen=nowhere&record=${encodeURIComponent(logo)}`);
    await requests.getByRole("link", { name: "Logo update" }).waitFor();
    check((await section(page, "Request").count()) === 0, "a record is shown on an unknown screen");
    check(
      (await screenTab(page, "Requests").getAttribute("aria-current")) === "page",
      "an unknown screen does not fall back to the first",
    );

    // Sessions live in the server process: after a restart the next request is refused, the records stay.
    await page.goto(logoAddress);
    await section(page, "Request").getByText("Converted").waitFor();
    await server.close();
    servers.delete(server);
    server = await start({ projectFile, dataFile, token, port });
    const refused = section(page, "Request");
    await refused.getByRole("button", { name: "Edit" }).click();
    await refused.getByLabel("Status").selectOption("Closed");
    await refused.getByRole("button", { name: "Save" }).click();
    await page.getByLabel("Access token").waitFor();
    await signIn(page, token);
    await section(page, "Request").getByText("Converted").waitFor();
    check(route(page).record === logo, "signing in again left the record's address");
    await until(() => requests.getByRole("link").count(), 3, "the requests after the restart");
    await requests.getByRole("link", { name: "Website redesign" }).click();
    await until(() => messages.getByRole("listitem").count(), 2, "the messages after the restart");
    await screenTab(page, "Contacts").click();
    await until(() => contacts.getByRole("link").count(), 2, "the contacts after the restart");

    // The screenshots show the request with its messages.
    const redesignAddress = `${server.url}?screen=requests&record=${encodeURIComponent(redesign)}`;
    await page.goto(redesignAddress);
    await section(page, "Request").getByText("Website redesign").waitFor();
    await section(page, "Contact").getByRole("link", { name: "A. Martin" }).waitFor();
    await until(() => messages.getByRole("listitem").count(), 2, "the messages on the request's address");
    await mkdir(join(root, "artifacts"), { recursive: true });
    await page.screenshot({ path: screenshot, fullPage: true });

    // On a phone the record replaces the list, with a way back.
    const phone = await open({ viewport: { width: 390, height: 844 } });
    await phone.goto(redesignAddress);
    await signIn(phone, token);
    await section(phone, "Request").getByText("Website redesign").waitFor();
    await until(() => phone.getByRole("list", { name: "Messages" }).getByRole("listitem").count(), 2, "the messages on a phone");
    await phone.getByRole("link", { name: "Back to the list" }).waitFor();
    await phone.screenshot({ path: phoneScreenshot, fullPage: true });

    // Signing out ends the session: sign-in again, also after a reload, and the API refuses.
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByLabel("Access token").waitFor();
    check((await page.getByRole("table").count()) === 0, "a table is shown after signing out");
    await page.reload();
    await page.getByLabel("Access token").waitFor();
    check((await page.getByText("A. Martin").count()) === 0, "a record is shown after signing out");
    const status = await page.evaluate(async () => (await fetch("/api/records/request")).status);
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

    // A project without screens says so, whatever its address asks for.
    const empty = await start({ projectFile: emptyFile, dataFile: join(dir, "empty.sqlite"), token });
    const blank = await open();
    await blank.goto(`${empty.url}?screen=requests`);
    await signIn(blank, token);
    await blank.getByText("This app has no screen yet.").waitFor();
    check((await blank.getByRole("navigation", { name: "Screens" }).count()) === 0, "an empty project shows screen tabs");

    check(errors.length === 0, `browser errors:\n${errors.join("\n")}`);
    console.log(`verify-server passed (screenshots: ${screenshot}, ${phoneScreenshot})`);
  } finally {
    await browser?.close();
    await Promise.allSettled([...servers].map((server) => server.close()));
    await rm(dir, { recursive: true, force: true });
  }
}

await main().catch((error) => {
  console.error(`verify-server failed: ${error.message}`);
  process.exit(1);
});
