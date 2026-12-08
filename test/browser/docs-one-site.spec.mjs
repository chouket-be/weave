import { expect, test } from "@playwright/test";

// The showroom and the component guide are part of the documentation (issue #15).
const pages = [
  "/docs/",
  "/docs/tokens/",
  "/docs/search/?q=token",
  "/docs/components/ui.html",
  "/docs/components/index.html",
  "/docs/components/ui-locales.html",
  "/docs/components/ui-data-blocks.html",
];

for (const width of [1440, 390]) {
  test(`at ${width} px every page has the Weave header, one click from the home page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto(path);
      const header = page.locator("header.ck-ui-document__header");
      await expect(header, path).toHaveCount(1);
      await expect(header, path).toContainText("Weave");
      await expect(header, path).toContainText("Alpha");
      await expect(header.getByRole("searchbox", { name: "Search the guides" }), path).toBeVisible();
      await expect(header.getByRole("combobox", { name: "Theme" }), path).toBeAttached();
      await expect(page, path).toHaveTitle(/Weave documentation$/);
      await header.getByRole("link", { name: "Weave" }).click();
      await expect(page, path).toHaveURL(/\/docs\/$/);
    }
  });
}

test("the sidebar lists the component guide, the showroom, the localized components and the data blocks", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/components/ui.html");
  const design = page.locator(".ck-ui-document__sidebar").getByRole("list", { name: "Design system" });
  await expect(design.getByRole("link")).toHaveText([
    "Brand identity",
    "Tokens",
    "Accessibility",
    "Component guide",
    "Showroom",
    "Components in other languages",
    "List and entry blocks",
  ]);
  await expect(design.getByRole("link", { name: "Component guide" })).toHaveAttribute("aria-current", "location");
});

test("the home page shows one main action and three paths", async ({ page }) => {
  await page.goto("/docs/");
  const main = page.locator("main");
  await expect(main.locator(".ck-ui-button[data-tone='primary']")).toHaveCount(1);
  await expect(main.getByRole("link", { name: "Start with Weave UI" })).toHaveAttribute(
    "href",
    "/docs/weave-ui/",
  );
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Build pages",
    "Look up the API",
    "Design system",
  ]);
});

test("Brand identity shows the colour swatches and the typefaces", async ({ page }) => {
  await page.goto("/docs/brand/");
  await expect(page.locator(".weave-documentation-swatches li strong")).toHaveText([
    "Paper",
    "Graphite",
    "Petrol",
    "Copper",
  ]);
  await expect(page.locator(".weave-documentation-swatch").first()).toHaveCSS(
    "background-color",
    "rgb(248, 247, 243)",
  );
  const newsreader = page.locator(".weave-documentation-typeface", { hasText: "Newsreader" });
  await expect(newsreader).toHaveCSS("font-family", /Newsreader/);
  await expect(page.locator(".weave-documentation-typeface", { hasText: "Instrument Sans" })).toHaveCSS(
    "font-family",
    /Instrument Sans/,
  );
});
