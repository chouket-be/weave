import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const guide = "/docs/components/ui.html";

test("find components by task and follow a link to a filtered-out reference", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(guide);
  const search = page.getByRole("searchbox", {
    name: "Find a component",
  });
  await search.fill("permission");
  await expect(
    page
      .getByRole("region", { name: "Component list" })
      .getByRole("link", { name: /^Switch/ }),
  ).toBeVisible();
  await expect(page.locator("#component-ListRowButton")).toBeHidden();
  await page.getByRole("link", { name: "ListRowButton", exact: true }).click();
  await expect(page).toHaveURL(/#component-ListRowButton$/);
  const reference = page.locator("#component-ListRowButton");
  await expect(reference).toBeVisible();
  await expect(reference).toBeFocused();
  await expect(reference).toContainText("show its record detail");
  await expect(reference.locator("pre")).toContainText("pressed");
  await page.screenshot({ path: testInfo.outputPath("component-by-task.png") });
  await page.reload();
  await expect(reference).toBeVisible();
});

test("use the screen example and download its own component source", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(guide);
  const list = page.getByRole("region", { name: "Request list" });
  const record = page.getByRole("region", { name: "Request record" });
  const row = list.getByRole("button", { name: /Noor Simon/ });
  await expect(record).toBeHidden();
  await row.focus();
  await page.keyboard.press("Space");
  await expect(record).toBeFocused();
  await expect(list).toBeHidden();
  await expect(record).toContainText("noor@example.invalid");
  await page.keyboard.press("Tab");
  await expect(
    record.getByRole("button", { name: "Back to requests" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(row).toBeFocused();
  await expect(record).toBeHidden();
  await page.keyboard.press("Space");

  const archive = record.getByRole("button", { name: "Archive record" });
  await archive.focus();
  await page.keyboard.press("Enter");
  const confirm = page.getByRole("dialog", { name: "Archive this record?" });
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(archive).toBeFocused();
  await archive.click();
  await confirm.getByRole("button", { name: "Archive record" }).click();
  await expect(record).toContainText("Archived");
  await expect(archive).toBeDisabled();

  const code = page
    .locator("summary")
    .filter({ hasText: "archive-request.tsx" });
  await code.click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download archive-request.tsx" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("archive-request.tsx");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString()).toContain('from "@chouket/weave-ui/components"');
  await code.click();
  await record.scrollIntoViewIfNeeded();
  await page
    .locator(".ck-ui-card")
    .filter({ has: record })
    .screenshot({
      path: testInfo.outputPath("ui-list-detail-mobile.png"),
    });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("screen-example-mobile.png"),
  });
});

test("keep counted filters reachable and confined on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(guide);
  const filters = page.getByRole("navigation", {
    name: "Filter requests",
  });
  const all = filters.getByRole("link", { name: "All requests 2" });
  const archived = filters.getByRole("link", { name: "Archived requests 0" });
  await expect(all).toHaveAttribute("aria-current", "page");
  expect(
    await filters
      .getByRole("list")
      .evaluate((list) => list.scrollWidth > list.clientWidth),
  ).toBe(true);
  await all.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(archived).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?request=archive#requests-example$/);
  await expect(archived).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByText("There are no requests in this view.", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.goBack();
  await expect(all).toHaveAttribute("aria-current", "page");
});

test("show both panes on desktop and select a record without moving focus", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(guide);
  const list = page.getByRole("region", { name: "Request list" });
  const record = page.getByRole("region", { name: "Request record" });
  await expect(list).toBeVisible();
  await expect(record).toContainText("lou@example.invalid");
  const row = list.getByRole("button", { name: /Noor Simon/ });
  await row.focus();
  await page.keyboard.press("Space");
  await expect(row).toBeFocused();
  await expect(record).toContainText("noor@example.invalid");
  await expect(
    record.getByRole("button", { name: "Back to requests" }),
  ).toBeHidden();
  await expect
    .poll(async () => (await record.boundingBox()).x)
    .toBeGreaterThan((await list.boundingBox()).x);
  await page
    .locator(".ck-ui-card")
    .filter({ has: list })
    .screenshot({
      path: testInfo.outputPath("ui-list-detail-desktop.png"),
    });
});

test("pick a suggestion with the keyboard and attach and reset files", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(guide);
  const contact = page.getByRole("combobox", { name: "Related contact" });
  const form = page.locator("form").filter({ has: contact });
  const date = form.getByLabel("Follow-up date");
  await contact.fill("zzz");
  await expect(
    form.getByRole("status").filter({ hasText: "No contacts found." }),
  ).toBeVisible();
  await contact.fill("no");
  await expect(form.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(form.getByRole("option", { selected: true })).toContainText(
    "Noor Simon",
  );
  await expect(contact).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(form.getByRole("option", { selected: true })).toContainText(
    "Sam Nolan",
  );
  await page.keyboard.press("Escape");
  await expect(contact).toHaveValue("no");
  await expect(contact).toHaveAttribute("aria-expanded", "false");
  await expect(contact).not.toHaveAttribute("aria-activedescendant");
  await page.keyboard.press("ArrowUp");
  await expect(form.getByRole("option", { selected: true })).toContainText(
    "Sam Nolan",
  );
  await expect((await date.boundingBox()).y).toBeGreaterThan(
    (await contact.boundingBox()).y,
  );
  await page
    .locator(".ck-ui-card")
    .filter({ has: form })
    .screenshot({
      path: testInfo.outputPath("ui-suggestions-mobile.png"),
    });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.keyboard.press("Enter");
  await expect(contact).toHaveValue("Sam Nolan");
  await expect(form.locator('input[name="contact"]')).toHaveValue("sam");
  await expect(contact).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(form.getByRole("listbox")).toBeHidden();

  const files = form.getByLabel("Attachments", { exact: true });
  await files.focus();
  await expect(files).toBeFocused();
  await expect(
    form.getByText("Choose files", { exact: true }),
  ).toHaveCSS("outline-style", "solid");
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    files.press("Enter"),
  ]);
  await chooser.setFiles([
    { name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("note") },
    { name: "suivi.txt", mimeType: "text/plain", buffer: Buffer.from("suivi") },
  ]);
  await expect(
    form.getByRole("status").filter({ hasText: "note.txt, suivi.txt" }),
  ).toBeVisible();
  expect(
    await form.evaluate((node) =>
      new FormData(node).getAll("attachments").map((file) => file.name),
    ),
  ).toEqual(["note.txt", "suivi.txt"]);
  await page
    .locator(".ck-ui-card")
    .filter({ has: form })
    .screenshot({
      path: testInfo.outputPath("ui-file-mobile.png"),
    });
  await form
    .getByRole("button", { name: "Reset form" })
    .click();
  await expect(contact).toBeEmpty();
  await expect(form.locator('input[name="contact"]')).toBeEmpty();
  await expect(files).toBeEmpty();
  await expect(form.getByText("note.txt, suivi.txt")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(async () => (await date.boundingBox()).x)
    .toBeGreaterThan((await contact.boundingBox()).x);
  await expect
    .poll(async () =>
      Math.abs((await date.boundingBox()).y - (await contact.boundingBox()).y),
    )
    .toBeLessThan(2);
});

test.describe("touch suggestions", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("select a suggestion by tapping its row", async ({ page }) => {
    await page.goto(guide);
    const contact = page.getByRole("combobox", { name: "Related contact" });
    await contact.fill("lou");
    await page.getByRole("option", { name: /Lou Martin/ }).tap();
    await expect(contact).toHaveValue("Lou Martin");
    await expect(page.getByRole("listbox")).toBeHidden();
  });
});
