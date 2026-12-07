import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [["light", 1440], ["dark", 390]]) {
  test(`navigation and feedback in ${mode} mode`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const region = page.getByRole("region", { name: "Navigation and progress" });
    const tabs = region.getByRole("navigation", { name: "Contact views" });
    await expect(tabs.getByRole("link", { name: "Requests" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: "Contacts" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?view=contacts$/);
    await expect(tabs.getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");

    const progress = region.getByRole("progressbar", { name: "Deposit paid" });
    await expect(progress).toHaveAttribute("aria-valuenow", "65");
    await expect(region.getByText("In progress")).toHaveCSS("border-top-style", "dashed");
    await expect(region.getByText("Cancelled")).toHaveCSS("text-decoration-line", "line-through");
    await region.getByRole("button", { name: "Search requests" }).click();
    const loading = region.getByRole("button", { name: "Stop searching" });
    await expect(loading).toHaveAttribute("aria-busy", "true");
    await expect(loading.locator(".ck-ui-pending")).toBeVisible();
    expect(await loading.locator(".ck-ui-pending").evaluate((element) =>
      getComputedStyle(element, "::before").animationName,
    )).toBe("none");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await region.screenshot({ path: testInfo.outputPath(`ui-feedback-${mode}.png`) });
    const close = region.getByRole("button", { name: "Close the summary" });
    expect((await close.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await close.focus();
    await page.keyboard.press("Space");
    await expect(close).toBeDisabled();
    await expect(progress).toBeHidden();
  });
}
