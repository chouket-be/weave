import { expect, test } from "@playwright/test";

// The documentation, the showroom and the component guide share one theme control (issue #12).
const pages = ["/docs/", "/docs/components/index.html", "/docs/components/ui.html"];

test("every documentation area offers the same theme control in its header", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of pages) {
    await page.goto(path);
    const theme = page.locator("header").getByRole("combobox", { name: "Theme" });
    await expect(theme, path).toBeVisible();
    await expect(theme.locator("option"), path).toHaveText(["System", "Light", "Dark"]);
    const box = await theme.boundingBox();
    expect(box.y, path).toBeLessThan(80);
    expect(box.x + box.width, path).toBeGreaterThan(1440 / 2);
  }
});

test("a theme chosen on one page carries to the others", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/");
  await page.getByRole("combobox", { name: "Theme" }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator("html"), path).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html"), path).toHaveCSS("color-scheme", "dark");
    await expect(page.getByRole("combobox", { name: "Theme" }), path).toHaveValue("dark");
  }

  await page.getByRole("combobox", { name: "Theme" }).selectOption("system");
  await page.goto("/docs/");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /./);
  await expect(page.getByRole("combobox", { name: "Theme" })).toHaveValue("system");
});
