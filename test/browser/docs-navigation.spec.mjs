import { expect, test } from "@playwright/test";

// The documentation navigation is grouped, and each link carries its page's title (issue #11).
test("the sidebar shows four titled groups named like their pages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/");
  const sidebar = page.locator(".ck-ui-document__sidebar");
  await expect(sidebar.locator(".ck-ui-document__group-title")).toHaveText([
    "Start",
    "Reference",
    "Design system",
    "Upgrade",
  ]);
  for (const name of ["Start", "Reference", "Design system", "Upgrade"]) {
    await expect(sidebar.getByRole("list", { name })).toBeVisible();
  }

  const links = await sidebar
    .getByRole("link")
    .evaluateAll((elements) => elements.map((link) => [link.textContent.trim(), link.href]));
  expect(links.length).toBeGreaterThan(8);
  for (const [label, href] of links) {
    await page.goto(href);
    await expect(page.locator("main h1"), href).toHaveText(label);
    // The showroom is static HTML with the documentation header but no sidebar.
    if (await sidebar.count()) {
      await expect(sidebar.getByRole("link", { name: label, exact: true })).toHaveAttribute(
        "aria-current",
        "location",
      );
    }
  }
});

test("the phone menu lists the same groups", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/tokens/");
  await page.locator(".ck-ui-document__menu").getByRole("button").click();
  const menu = page.locator(".ck-ui-document__menu nav");
  await expect(menu.locator(".ck-ui-menu__title")).toHaveText([
    "Start",
    "Reference",
    "Design system",
    "Upgrade",
  ]);
  await expect(menu.getByRole("link", { name: "Tokens", exact: true })).toHaveAttribute(
    "aria-current",
    "location",
  );
});
