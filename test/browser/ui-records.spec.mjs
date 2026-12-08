import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 320],
]) {
  test(`rows and record details at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const records = page.getByRole("region", { name: "Stay records" });
    const row = records.getByRole("button", { name: /Camille Laurent/ });
    await row.focus();
    await page.keyboard.press("Space");
    await expect(row).toHaveAttribute("aria-pressed", "true");
    const pill = await row.getByText("Pending").boundingBox();
    expect(pill.height).toBeLessThan(42);
    const title = await row.getByText("Camille Laurent").boundingBox();
    // The text column gives way to the side, so a name may wrap onto two lines.
    expect(title.width).toBeGreaterThan(48);
    await expect(
      records.getByRole("link", { name: /New Stay details/ }),
    ).toHaveAttribute("href", "#record-metrics");
    await expect(
      records.getByRole("heading", { name: "Deposit received" }),
    ).toBeVisible();
    await expect(
      records.getByText("24 December", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await records.screenshot({
      path: testInfo.outputPath(`ui-records-${mode}.png`),
    });

    const list = page.getByRole("region", { name: "All stays" });
    const box = list.locator(".ck-ui-scroll-box");
    const open = list.getByRole("button", {
      name: "Show the last stay",
    });
    await open.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await open.click();
    await expect(
      list.getByRole("link", { name: "Stay 24 Orchard cottage" }),
    ).toHaveAttribute("aria-current", "true");
    const scrollPosition = expect.poll(() =>
      box.evaluate((element) => element.scrollTop),
    );
    if (width >= 900) await scrollPosition.toBeGreaterThan(0);
    else await scrollPosition.toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    if (width >= 900) {
      expect(
        await box.evaluate((element) => {
          const bounds = element.getBoundingClientRect();
          const item = element
            .querySelector("[aria-current=true]")
            .getBoundingClientRect();
          return item.top >= bounds.top && item.bottom <= bounds.bottom;
        }),
      ).toBe(true);
    }
  });
}
