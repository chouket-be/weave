import { expect, test } from "@playwright/test";

// Search results can be chosen from: query kept, groups titled, an excerpt under each guide (issue #13).
test("search results keep the query and show titled groups with excerpts", async ({ page }) => {
  await page.goto("/docs/search/?q=button");
  await expect(page.getByRole("searchbox", { name: "Search the guides" })).toHaveValue("button");

  const heading = page.locator("main h1");
  await expect(heading).toHaveText("Search results");
  await expect(heading.locator("xpath=..")).not.toHaveAttribute("data-editorial");

  await expect(page.getByRole("heading", { level: 2, name: "Guides", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "API", exact: true })).toBeVisible();

  const guides = page.locator(".weave-documentation-results > li");
  expect(await guides.count()).toBeGreaterThan(0);
  for (const result of await guides.all()) {
    await expect(result.getByRole("link")).toBeVisible();
    await expect(result.locator("strong").first()).toHaveText(/^button$/i);
  }
});
