import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pageUrl = "/docs/components/ui-primitives.html";

for (const mode of ["light", "dark"]) {
  test(`switch states and keyboard in ${mode} mode`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto(pageUrl);
    const region = page.getByRole("region", { name: "Module access" });
    const contact = region.getByRole("switch", { name: "Contact access" });
    const site = region.getByRole("switch", { name: "Site access" });
    const team = region.getByRole("switch", { name: "Team access" });
    const settings = region.getByRole("switch", { name: "Settings access" });
    const stats = region.getByRole("switch", { name: "Statistics access" });
    const reports = region.getByRole("switch", { name: "Reports access" });

    await expect(contact).toHaveAttribute("aria-checked", "false");
    await expect(site).toHaveAttribute("aria-checked", "true");
    await expect(team).toBeDisabled();
    await expect(team).toHaveAttribute("aria-checked", "true");
    await expect(settings).toBeDisabled();
    await expect(settings).toHaveAttribute("aria-checked", "false");
    await expect(stats).toHaveAttribute("aria-busy", "true");
    await expect(stats).toBeDisabled();
    await expect(reports).toHaveAttribute("aria-invalid", "true");
    await expect(reports).toHaveAccessibleDescription(
      "Could not save. Try again.",
    );

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await contact.focus();
      for (const control of await region.getByRole("switch").all()) {
        const box = await control.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await region.screenshot({
        path: testInfo.outputPath(`ui-switch-${mode}-${width}.png`),
      });
    }

    await page.keyboard.press("Space");
    await expect(contact).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Enter");
    await expect(contact).toHaveAttribute("aria-checked", "false");
    await contact.click();
    await expect(contact).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Tab");
    await expect(site).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(stats).toBeFocused();
    await page.keyboard.press("Space");
    await stats.click({ force: true });
    await expect(stats).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Tab");
    await expect(reports).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(reports).toHaveAttribute("aria-checked", "true");
    await expect(reports).not.toHaveAttribute("aria-invalid");
  });
}

test.describe("touch and forced colors", () => {
  test.use({
    hasTouch: true,
    forcedColors: "active",
    viewport: { width: 390, height: 850 },
  });

  test("the switch responds to tap and keeps a visible track", async ({ page }) => {
    await page.goto(pageUrl);
    const contact = page.getByRole("switch", { name: "Contact access" });
    const track = contact.locator(".ck-ui-switch__track");
    await expect(track).toHaveCSS("outline-style", "solid");
    await contact.tap();
    await expect(contact).toHaveAttribute("aria-checked", "true");
    await expect(track).toHaveCSS("justify-content", /^(flex|flow)-end$/);
    await contact.tap();
    await expect(contact).toHaveAttribute("aria-checked", "false");
  });
});
