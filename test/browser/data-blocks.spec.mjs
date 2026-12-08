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
  // The page stays where it is: the host owns the address.
  expect(new URL(page.url()).search).toBe("");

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
