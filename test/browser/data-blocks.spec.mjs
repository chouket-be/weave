import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 320],
]) {
  test(`data blocks at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-data-blocks.html");
    const region = page.getByRole("region", { name: "Data blocks", exact: true });
    const table = region.getByRole("table", { name: "Bookings list" });
    await expect(table.locator("caption")).toHaveText("Bookings list");
    await expect(table.getByRole("columnheader")).toHaveText([
      "Client",
      "Date",
      "Status",
      "Deposit",
    ]);
    await expect(region.getByText("Nothing here yet.")).toBeVisible();

    await region.getByRole("textbox", { name: "Client" }).fill("Camille Laurent");
    await region.getByLabel("Date").fill("2026-12-24");
    await region.getByRole("combobox", { name: "Status" }).selectOption("Confirmed");
    const deposit = region.getByRole("spinbutton", { name: "Deposit" });
    await expect(deposit).toHaveAttribute("step", "any");
    await deposit.fill("12.50");
    await region.getByRole("button", { name: "Add booking" }).click();
    await expect(region.getByRole("status")).toHaveText("Booking added.");
    const row = table.getByRole("row", { name: /Camille Laurent/ });
    await expect(row).toContainText("2026-12-24");
    await expect(row).toContainText("Confirmed");
    await expect(row).toContainText("12.50");
    await expect(region.getByRole("textbox", { name: "Client" })).toHaveValue("");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await region.screenshot({
      path: testInfo.outputPath(`data-blocks-${mode}.png`),
    });

    const failing = page.getByRole("region", {
      name: "Data blocks with a refusing server",
      exact: true,
    });
    await failing.getByRole("textbox", { name: "Client" }).fill("Noor Haddad");
    await failing.getByLabel("Date").fill("2026-12-30");
    await failing.getByRole("button", { name: "Add booking" }).click();
    await expect(failing.getByRole("status")).toHaveText("The server refused the record.");
    await expect(failing.getByRole("textbox", { name: "Client" })).toHaveValue("Noor Haddad");

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("data blocks without records", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const region = page.getByRole("region", {
    name: "Data blocks without records",
    exact: true,
  });
  await expect(region.getByText("These records are not available.")).toBeVisible();
  await expect(region.getByRole("button", { name: "Add booking" })).toBeDisabled();
});

// The requests app: templates/requests in an in-memory adapter seeded with 60 contacts and 7 requests.
const requestsApp = (page) =>
  page.getByRole("region", { name: "Requests app", exact: true });
const dataRows = (table) => table.locator("tbody tr");

test("screens are tabs", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  const screens = app.getByRole("navigation", { name: "Screens" });
  await expect(screens.getByRole("link")).toHaveText(["Requests", "Contacts"]);
  const requests = screens.getByRole("link", { name: "Requests" });
  const contacts = screens.getByRole("link", { name: "Contacts" });
  await expect(requests).toHaveAttribute("aria-current", "page");
  await expect(contacts).not.toHaveAttribute("aria-current");
  await expect(app.getByRole("table", { name: "Requests" })).toBeVisible();
  await expect(app.getByRole("heading", { name: "New contact" })).toHaveCount(0);

  await contacts.click();
  await expect(contacts).toHaveAttribute("aria-current", "page");
  await expect(requests).not.toHaveAttribute("aria-current");
  await expect(app.getByRole("table", { name: "Requests" })).toHaveCount(0);
  await expect(app.getByRole("table", { name: "Contacts" })).toBeVisible();
  await expect(app.getByRole("heading", { name: "New contact" })).toBeVisible();
  // This host mirrors the route in its address.
  expect(new URL(page.url()).search).toBe("?screen=contacts");

  await requests.focus();
  await page.keyboard.press("Enter");
  await expect(requests).toHaveAttribute("aria-current", "page");
  await expect(app.getByRole("table", { name: "Requests" })).toBeVisible();
});

test("an empty project says so", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const none = page.getByRole("region", { name: "App without screens", exact: true });
  await expect(none.getByText("This app has no screen yet.")).toBeVisible();
  await expect(none.getByRole("navigation")).toHaveCount(0);
  const empty = page.getByRole("region", { name: "App with an empty screen", exact: true });
  await expect(empty.getByText("This screen is empty.")).toBeVisible();
  // One screen needs no tabs.
  await expect(empty.getByRole("navigation")).toHaveCount(0);
});

test("filters count and filter", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  const filters = app.getByRole("group", { name: "Status" });
  await expect(filters.getByRole("button")).toHaveText([
    "All",
    "New 3",
    "In progress 2",
    "Converted 1",
    "Closed 1",
  ]);
  const all = filters.getByRole("button", { name: "All" });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  const table = app.getByRole("table", { name: "Requests" });
  await expect(dataRows(table)).toHaveCount(7);
  // Newest first; the contact column shows the linked contact's name, not its id.
  await expect(dataRows(table).first()).toContainText("Quote for a terrace");
  await expect(dataRows(table).first()).toContainText("Camille Laurent");

  const fresh = filters.getByRole("button", { name: "New 3" });
  await fresh.click();
  await expect(fresh).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveAttribute("aria-pressed", "false");
  await expect(dataRows(table)).toHaveCount(3);
  for (const row of await dataRows(table).all()) await expect(row).toContainText("New");
  await expect(table).not.toContainText("In progress");

  await all.click();
  await expect(dataRows(table)).toHaveCount(7);
});

test("search finds a contact", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await app.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: "Contacts" }).click();
  const table = app.getByRole("table", { name: "Contacts" });
  await app.getByRole("searchbox", { name: "Search" }).fill("noor hadd");
  await expect(dataRows(table)).toHaveCount(1);
  await expect(dataRows(table)).toContainText("Noor Haddad");
  // A row opens the record on the screen the list names.
  await expect(table.getByRole("link", { name: "Noor Haddad" })).toHaveAttribute(
    "href",
    /^\?screen=contacts&record=/,
  );
  await expect(app.getByRole("button", { name: "Show more" })).toHaveCount(0);
  await app.getByRole("searchbox", { name: "Search" }).fill("nobody by that name");
  await expect(table).toContainText("Nothing here yet.");
});

test("show more loads the next page", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await app.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: "Contacts" }).click();
  const table = app.getByRole("table", { name: "Contacts" });
  await expect(dataRows(table)).toHaveCount(50);
  const more = app.getByRole("button", { name: "Show more" });
  await more.click();
  await expect(dataRows(table)).toHaveCount(60);
  await expect(more).toHaveCount(0);
  // The button left with the last page: focus goes to the table, not to the page body.
  await expect(app.getByRole("region", { name: "Contacts", exact: true })).toBeFocused();
});

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 320],
]) {
  test(`requests app at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-data-blocks.html");
    const app = requestsApp(page);
    await app.getByRole("group", { name: "Status" }).getByRole("button", { name: "In progress 2" }).click();
    await expect(dataRows(app.getByRole("table", { name: "Requests" }))).toHaveCount(2);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await app.screenshot({ path: testInfo.outputPath(`requests-app-${mode}.png`) });

    await app.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: "Contacts" }).click();
    await expect(app.getByRole("searchbox", { name: "Search" })).toBeVisible();
    await app.screenshot({ path: testInfo.outputPath(`contacts-${mode}.png`) });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("a host shapes the links", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = page.getByRole("region", { name: "App with its own addresses", exact: true });
  const screens = app.getByRole("navigation", { name: "Address screens" });
  await expect(screens.getByRole("link", { name: "People" })).toHaveAttribute("href", "#people");
  await expect(screens.getByRole("link", { name: "Notes" })).toHaveAttribute("href", "#notes");
  const table = app.getByRole("table", { name: "People by address" });
  await expect(table.getByRole("link").first()).toHaveAttribute("href", /^#people\/contact-\d+$/);
});

test("a failed search keeps its field", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = page.getByRole("region", { name: "Lists with a failing server", exact: true });
  const table = app.getByRole("table", { name: "Unsteady contacts" });
  await expect(dataRows(table)).toHaveCount(50);
  const search = app.getByRole("searchbox", { name: "Search" });
  await search.fill("fail");
  await expect(app.getByText("These records are not available.")).toBeVisible();
  await expect(search).toBeVisible();
  await expect(search).toBeFocused();
  await search.fill("");
  await expect(app.getByText("These records are not available.")).toHaveCount(0);
  await expect(dataRows(table)).toHaveCount(50);
});

test("a failed page says so and keeps the rows", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = page.getByRole("region", { name: "Lists with a failing server", exact: true });
  const table = app.getByRole("table", { name: "Unsteady contacts" });
  await expect(dataRows(table)).toHaveCount(50);
  await app.getByRole("button", { name: "Show more" }).click();
  await expect(app.getByText("The next page is not available.")).toBeVisible();
  await expect(dataRows(table)).toHaveCount(50);
  await expect(app.getByRole("button", { name: "Show more" })).toBeVisible();
});

// Browse, record and related blocks. The requests app seeds two messages on "Fix a leaking roof".
const requestsTable = (app) => app.getByRole("table", { name: "Requests" });
const choose = (app, subject) =>
  requestsTable(app).getByRole("link", { name: subject, exact: true }).click();

test("choosing a request shows it with its contact and messages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await expect(app.getByText("Choose a record to see it here.")).toBeVisible();
  await choose(app, "Fix a leaking roof");
  await expect(
    requestsTable(app).getByRole("link", { name: "Fix a leaking roof" }),
  ).toHaveAttribute("aria-current", "true");
  // The list stays beside the detail on a wide screen.
  await expect(requestsTable(app)).toBeVisible();
  await expect(app.getByRole("link", { name: "Back to the list" })).toBeHidden();

  const request = app.getByLabel("Request", { exact: true });
  await expect(request).toContainText("Fix a leaking roof");
  await expect(request).toContainText("E-mail");
  await expect(request).toContainText("Created");
  const contact = app.getByLabel("Contact", { exact: true });
  await expect(contact).toContainText("noor.haddad@example.invalid");
  await expect(app.getByRole("link", { name: "Noor Haddad", exact: true })).toHaveAttribute(
    "href",
    /^\?screen=contacts&record=contact-\d+$/,
  );
  const messages = app.getByRole("list", { name: "Messages" });
  await expect(messages.getByRole("listitem")).toHaveCount(2);
  // Oldest first.
  await expect(messages.getByRole("listitem").first()).toContainText(
    "Water comes through the ceiling after rain.",
  );

  // The contact's title opens it on the contacts screen, where its requests link back.
  await app.getByRole("link", { name: "Noor Haddad", exact: true }).click();
  const requests = app.getByRole("table", { name: "Contact requests" });
  await expect(dataRows(requests)).toHaveCount(2);
  await requests.getByRole("link", { name: "Fix a leaking roof" }).click();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Fix a leaking roof");
});

test("the address keeps the chosen record", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await choose(app, "Garden lighting");
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Garden lighting");
  expect(new URL(page.url()).search).toMatch(/^\?screen=requests&record=request-\d+$/);
  await page.reload();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Garden lighting");
  await expect(
    requestsTable(app).getByRole("link", { name: "Garden lighting" }),
  ).toHaveAttribute("aria-current", "true");
});

test("a missing record says so", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await choose(app, "Repair a fence");
  await app.getByRole("button", { name: "Delete" }).click();
  await app.getByRole("button", { name: "Delete" }).click();
  await expect(requestsTable(app).getByRole("link", { name: "Repair a fence" })).toHaveCount(0);
  // Back to the deleted record's address.
  await page.goBack();
  await expect(app.getByText("This record no longer exists.")).toBeVisible();
  await expect(app.getByLabel("Request", { exact: true })).toHaveCount(0);
});

test("editing a status moves the record between filters", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  const filters = app.getByRole("group", { name: "Status" });
  await expect(filters.getByRole("button", { name: "New 3" })).toBeVisible();
  await choose(app, "Replace a window");
  await app.getByRole("button", { name: "Edit" }).click();
  // The button leaves with the form: focus goes to its first field.
  await expect(app.getByRole("textbox", { name: "Subject" })).toBeFocused();
  await expect(app.getByRole("textbox", { name: "Subject" })).toHaveValue("Replace a window");
  // A link field is a select of the target's records, named by their title.
  const contact = app.getByRole("combobox", { name: "Contact" });
  await expect(contact.locator("option:checked")).toHaveText("Mila Laurent");
  const status = app.getByRole("combobox", { name: "Status" });
  await expect(status).toHaveValue("New");
  await status.selectOption("In progress");
  await app.getByRole("button", { name: "Save" }).click();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("In progress");
  await expect(app.getByRole("button", { name: "Edit" })).toBeFocused();
  await expect(filters.getByRole("button")).toHaveText([
    "All",
    "New 2",
    "In progress 3",
    "Converted 1",
    "Closed 1",
  ]);
  await filters.getByRole("button", { name: "In progress 3" }).click();
  await expect(requestsTable(app)).toContainText("Replace a window");

  // Cancel leaves the record as it was.
  await app.getByRole("button", { name: "Edit" }).click();
  await app.getByRole("textbox", { name: "Subject" }).fill("Something else");
  await app.getByRole("button", { name: "Cancel" }).click();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Replace a window");
});

test("deleting a record updates list and counts", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  const filters = app.getByRole("group", { name: "Status" });
  // Deleted while a filter is active: the row leaves the filtered list and the counts drop.
  await filters.getByRole("button", { name: "New 3" }).click();
  await expect(dataRows(requestsTable(app))).toHaveCount(3);
  await choose(app, "Quote for a terrace");
  await app.getByRole("button", { name: "Delete" }).click();
  // Asked in place: no browser dialog.
  await expect(app.getByText("Delete this record? This cannot be undone.")).toBeVisible();
  await expect(app.getByRole("button", { name: "Cancel" })).toBeFocused();
  await app.getByRole("button", { name: "Cancel" }).click();
  await expect(app.getByText("Delete this record? This cannot be undone.")).toHaveCount(0);
  await app.getByRole("button", { name: "Delete" }).click();
  await app.getByRole("button", { name: "Delete" }).click();
  await expect(dataRows(requestsTable(app))).toHaveCount(2);
  await expect(requestsTable(app)).not.toContainText("Quote for a terrace");
  const fresh = filters.getByRole("button", { name: "New 2" });
  await expect(fresh).toHaveAttribute("aria-pressed", "true");
  await expect(filters.getByRole("button")).toHaveText(["All", "New 2", "In progress 2", "Converted 1", "Closed 1"]);
  await expect(app.getByRole("heading", { name: "Requests", exact: true })).toBeFocused();
  await expect(app.getByText("Choose a record to see it here.")).toBeVisible();
  expect(new URL(page.url()).search).toBe("?screen=requests");
});

test("a linked contact cannot be deleted", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await app.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: "Contacts" }).click();
  await app.getByRole("searchbox", { name: "Search" }).fill("noor hadd");
  const table = app.getByRole("table", { name: "Contacts" });
  await expect(dataRows(table)).toHaveCount(1);
  await table.getByRole("link", { name: "Noor Haddad" }).click();
  await app.getByRole("button", { name: "Delete" }).click();
  await app.getByRole("button", { name: "Delete" }).click();
  await expect(
    app.getByText("Contact is linked from 2 records: it cannot be deleted."),
  ).toBeVisible();
  await expect(app.getByLabel("Contact details", { exact: true })).toContainText("Noor Haddad");
  await expect(dataRows(table)).toHaveCount(1);
  await expect(app.getByRole("button", { name: "Delete" })).toBeFocused();
});

test("a message added from the detail joins the conversation", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await choose(app, "Fix a leaking roof");
  const messages = app.getByRole("list", { name: "Messages" });
  await expect(messages.getByRole("listitem")).toHaveCount(2);
  // The request is the chosen one: the form does not ask for it.
  await expect(app.getByRole("combobox", { name: "Request" })).toHaveCount(0);
  await app.getByRole("textbox", { name: "Author" }).fill("Noor Haddad");
  await app.getByRole("combobox", { name: "Direction" }).selectOption("In");
  await app.getByRole("textbox", { name: "Body" }).fill("Thursday suits me.");
  await app.getByLabel("Date").fill("2026-11-22");
  await app.getByRole("button", { name: "Add message" }).click();
  await expect(app.getByText("Message added.")).toBeVisible();
  await expect(messages.getByRole("listitem")).toHaveCount(3);
  await expect(messages.getByRole("listitem").last()).toContainText("Thursday suits me.");
});

test("on a narrow screen the detail replaces the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = requestsApp(page);
  await expect(requestsTable(app)).toBeVisible();
  await expect(app.getByText("Choose a record to see it here.")).toBeHidden();
  await choose(app, "Garden lighting");
  await expect(requestsTable(app)).toBeHidden();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Garden lighting");
  await expect(app.getByRole("heading", { name: "Request", exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await app.getByRole("link", { name: "Back to the list" }).click();
  await expect(requestsTable(app)).toBeVisible();
  await expect(app.getByLabel("Request", { exact: true })).toBeHidden();
  await expect(app.getByRole("heading", { name: "Requests", exact: true })).toBeFocused();
});

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 390],
]) {
  test(`record detail at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-data-blocks.html");
    const app = requestsApp(page);
    await choose(app, "Fix a leaking roof");
    await expect(app.getByRole("list", { name: "Messages" }).getByRole("listitem")).toHaveCount(2);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await app.screenshot({ path: testInfo.outputPath(`record-${mode}.png`) });

    await app.getByRole("button", { name: "Edit" }).click();
    await app.getByRole("button", { name: "Delete" }).waitFor({ state: "detached" });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await app.getByRole("button", { name: "Cancel" }).click();
    await app.getByRole("button", { name: "Delete" }).click();
    await expect(app.getByText("Delete this record? This cannot be undone.")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await app.screenshot({ path: testInfo.outputPath(`record-delete-${mode}.png`) });

    await app.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: "Contacts" }).click();
    await app.getByRole("table", { name: "Contacts" }).getByRole("link", { name: "Noor Haddad" }).click();
    await expect(dataRows(app.getByRole("table", { name: "Contact requests" }))).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await app.screenshot({ path: testInfo.outputPath(`contact-${mode}.png`) });
  });
}

// A request whose contact no longer exists: seeded past the adapter's checks.
const lostApp = (page) =>
  page.getByRole("region", { name: "Requests with a lost contact", exact: true });

test("a linked record that no longer exists says so", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = lostApp(page);
  await app.getByRole("table", { name: "Lost contact requests" }).getByRole("link", { name: "Repair the gate" }).click();
  await expect(app.getByLabel("Request", { exact: true })).toContainText("Repair the gate");
  await expect(app.getByText("This record no longer exists.")).toBeVisible();
  await expect(app.getByLabel("Contact", { exact: true })).toHaveCount(0);
});

test("a link field whose records cannot be listed says so and keeps its select", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = lostApp(page);
  await app.getByRole("table", { name: "Lost contact requests" }).getByRole("link", { name: "Repair the gate" }).click();
  await app.getByRole("button", { name: "Edit" }).click();
  const contact = app.getByRole("combobox", { name: "Contact" });
  // Focused while its choices load: the failure must not replace the select.
  await contact.focus();
  await expect(app.getByText("These records are not available.")).toBeVisible();
  await expect(contact).toBeFocused();
  await expect(contact).toHaveAccessibleDescription("These records are not available.");
  await expect(contact).toHaveValue("contact-404");
});

test("a refused save keeps the input", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const app = lostApp(page);
  await app.getByRole("table", { name: "Lost contact requests" }).getByRole("link", { name: "Repair the gate" }).click();
  await app.getByRole("button", { name: "Edit" }).click();
  const subject = app.getByRole("textbox", { name: "Subject" });
  await subject.fill("Repair the garden gate");
  await app.getByRole("button", { name: "Save" }).click();
  await expect(app.getByText("Contact: no such record")).toBeVisible();
  await expect(subject).toHaveValue("Repair the garden gate");
  await expect(app.getByRole("button", { name: "Save" })).toBeVisible();
  await expect(app.getByLabel("Request", { exact: true })).toHaveCount(0);
});
