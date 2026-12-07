import { expect, test } from "@playwright/test";

// Each guide opens with its title, its summary and its table of contents (issue #10).
const guides = ["/docs/first-code-project/", "/docs/contact-page-tutorial/", "/docs/api-reference/"];

test("on a wide screen, a guide shows its head and contents without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of guides) {
    await page.goto(path);
    const heading = page.locator("main h1");
    const lead = page.locator("main .ck-ui-head__lead");
    const contents = page.getByRole("navigation", { name: "In this guide" });
    for (const element of [heading, lead, contents]) {
      await expect(element, path).toBeInViewport({ ratio: 1 });
    }
    await expect(page.locator("main details", { hasText: "In this guide" }), path).toBeHidden();
    await expect(page.locator("header"), path).toContainText("Alpha");
    await expect(page.locator("main"), path).not.toContainText("Version");

    const edges = await page
      .locator("main .weave-documentation-article > *, main .weave-documentation-head")
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.getBoundingClientRect().width > 0)
          .map((element) => Math.round(element.getBoundingClientRect().right)),
      );
    expect(Math.max(...edges) - Math.min(...edges), path).toBeLessThanOrEqual(1);
  }
});

test("pages with and without a table of contents keep the same columns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const positions = [];
  for (const path of ["/docs/", "/docs/tokens/", "/docs/first-code-project/"]) {
    await page.goto(path);
    const [brand, main] = await Promise.all([
      page.locator(".ck-ui-document__brand").boundingBox(),
      page.locator("main").boundingBox(),
    ]);
    positions.push([Math.round(brand.x), Math.round(main.x)]);
  }
  expect(new Set(positions.map(String)).size).toBe(1);
});

test("on a phone, the table of contents stays closed under the summary", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of guides) {
    await page.goto(path);
    const lead = page.locator("main .ck-ui-head__lead");
    const disclosure = page.locator("main details", { hasText: "In this guide" });
    await expect(lead, path).toBeVisible();
    await expect(disclosure, path).toBeVisible();
    await expect(disclosure, path).not.toHaveAttribute("open");
    const [leadBox, disclosureBox] = [await lead.boundingBox(), await disclosure.boundingBox()];
    expect(disclosureBox.y, path).toBeGreaterThan(leadBox.y);
    await expect(page.getByRole("navigation", { name: "In this guide" }), path).toBeHidden();
  }
});
