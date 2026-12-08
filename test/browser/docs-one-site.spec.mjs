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
      if (width >= 900) {
        await expect(header.getByRole("searchbox", { name: "Search the guides" }), path).toBeVisible();
      } else {
        const searchToggle = header.getByRole("button", { name: "Search the guides" });
        const searchbox = header.getByRole("searchbox", { name: "Search the guides" });
        await expect(searchToggle, path).toBeVisible();
        await expect(searchbox, path).toBeHidden();
        await searchToggle.click();
        await expect(searchbox, path).toBeVisible();
        await expect(searchbox, path).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(searchbox, path).toBeHidden();
        await expect(searchToggle, path).toBeFocused();
        if (path !== "/docs/components/index.html") {
          const menu = header.getByRole("button", { name: "Documentation" });
          const brand = header.locator(".ck-ui-document__brand");
          await expect(menu, path).toBeVisible();
          const [menuBox, brandBox, titleBox] = await Promise.all([
            menu.boundingBox(),
            brand.boundingBox(),
            page.locator("main h1").boundingBox(),
          ]);
          expect(Math.abs(menuBox.y - brandBox.y), path).toBeLessThan(12);
          expect(titleBox.y, path).toBeLessThan(120);
        }
      }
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

test.describe("phone header interactions", () => {
  test.use({ hasTouch: true });

  test("at 390 px search and menu work with touch and keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/docs/");
    const header = page.locator("header.ck-ui-document__header");
    const menu = header.getByRole("button", { name: "Documentation" });
    const searchToggle = header.getByRole("button", { name: "Search the guides" });

    const [menuBox, searchBox, titleBox] = await Promise.all([
      menu.boundingBox(),
      searchToggle.boundingBox(),
      page.locator("main h1").boundingBox(),
    ]);
    expect(menuBox.height).toBeGreaterThanOrEqual(44);
    expect(searchBox.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(menuBox.y - searchBox.y)).toBeLessThan(8);
    expect(titleBox.y).toBeLessThan(120);

    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const tokensLink = header.getByRole("link", { name: "Tokens", exact: true });
    await tokensLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/docs\/tokens\/$/);
    await expect(page.locator("main h1")).toHaveText("Tokens");

    await searchToggle.tap();
    const searchInput = header.getByRole("searchbox", { name: "Search the guides" });
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toBeFocused();
    await searchInput.fill("button");
    await searchInput.press("Enter");
    await expect(page).toHaveURL(/\/docs\/search\/\?q=button$/);
    await expect(page.locator("main h1")).toHaveText("Search results");
    expect((await page.locator("main h1").boundingBox()).y).toBeLessThan(120);
  });
});
