import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const guide = "/docs/components/ui.html";

test("the guide finds a component and shows its generated type", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(guide);
  const search = page.getByRole("searchbox", {
    name: "Find a component",
  });
  const results = page.locator("#components").getByRole("status");
  await search.fill("IconButton");
  await expect(results).toHaveText("1 result");
  const icon = page.getByRole("link", { name: /^IconButton/ });
  await icon.click();
  const detail = page.getByRole("region", { name: "Component details" });
  await expect(
    detail.getByRole("heading", { name: "IconButton" }),
  ).toBeVisible();
  await expect(detail.getByLabel("TypeScript declaration")).toContainText(
    "label: string",
  );
  await expect(
    page.getByRole("region", { name: "Component list" }),
  ).toBeVisible();
  await expect(detail).toBeFocused();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("link", { name: "Download the TypeScript declarations" })
      .click(),
  ]);
  expect(download.suggestedFilename()).toBe("chouket-ui.d.ts");
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString()).toContain(
    "export declare function Switch",
  );
  await page.getByRole("link", { name: "Components", exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("ui-docs-light.png") });
  await search.fill("nonexistent");
  await expect(results).toHaveText("0 results");
  await expect(
    page.getByText("Try a different name or clear the search."),
  ).toBeVisible();
  await search.fill("expected format");
  await expect(
    page
      .getByRole("region", { name: "Component list" })
      .getByRole("link", { name: /^FieldHelp/ }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("the English guide and a live confirmation fit at 320px in dark mode", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(guide);
  await page.getByLabel("Theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.getByLabel("Theme")).toHaveValue("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const menu = page.getByRole("button", { name: "Documentation" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  // The menu leads to the other documentation pages; the sections of this page are under "On this page".
  await menu.click();
  await expect(
    page.getByRole("link", { name: "Component guide", exact: true }),
  ).toHaveAttribute("aria-current", "location");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await page.locator("summary", { hasText: "On this page" }).click();
  await page.getByRole("link", { name: "Screen patterns" }).click();
  await expect(
    page.getByRole("heading", { name: "Screen patterns" }),
  ).toBeInViewport();

  const archive = page.getByRole("button", {
    name: "Archive request",
    exact: true,
  });
  await archive.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Archive this request?" });
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath("ui-docs-dark.png") });
  await page.keyboard.press("Escape");
  await expect(archive).toBeFocused();
  await archive.click();
  await dialog.getByRole("button", { name: "Archive request" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Request archived." }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("filter the reference and return to the same result at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(guide);
  const componentNav = page.getByRole("navigation", {
    name: "Component categories",
  });
  const layouts = componentNav.getByRole("link", {
    name: /^Layout and content /,
  });
  await layouts.click();
  await expect(layouts).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(/#components-layout$/);
  const list = page.getByRole("region", { name: "Component list" });
  await expect(list.getByRole("link", { name: /^IconButton/ })).toHaveCount(0);
  const search = list.getByRole("searchbox", {
    name: "Find a component",
  });
  await search.fill("CodeBlock");
  const row = list.getByRole("link", { name: /^CodeBlock/ });
  await row.focus();
  await page.keyboard.press("Enter");
  const detail = page.getByRole("region", { name: "Component details" });
  await expect(detail).toBeFocused();
  await expect(
    detail.getByRole("heading", { name: "CodeBlock" }),
  ).toBeVisible();
  await expect(list).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(
    detail.getByRole("button", { name: "Back to components" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(row).toBeFocused();
  await expect(search).toHaveValue("CodeBlock");
  await expect(layouts).toHaveAttribute("aria-current", "page");
  await expect(detail).toBeHidden();
  await page.goBack();
  await expect(
    detail.getByRole("heading", { name: "CodeBlock" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    detail.getByRole("heading", { name: "CodeBlock" }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
