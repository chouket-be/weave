import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 320],
  ["dark", 320],
  ["light", 390],
  ["dark", 390],
  ["light", 1440],
]) {
  test(`a row keeps its side on the same line in ${mode} mode at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const records = page.getByRole("region", { name: "Stay records" });
    const rows = records.locator(".ck-ui-row:has(> .ck-ui-row__side)");
    expect(await rows.count()).toBeGreaterThanOrEqual(3);
    for (const row of await rows.all()) {
      const box = await row.boundingBox();
      const text = await row.locator(".ck-ui-row__text").boundingBox();
      const side = await row.locator(".ck-ui-row__side").boundingBox();
      // The side is at the end of the row, beside the text, never under it.
      expect(side.x).toBeGreaterThanOrEqual(text.x + text.width - 1);
      expect(side.y).toBeLessThan(text.y + text.height);
      expect(side.x + side.width).toBeLessThanOrEqual(box.x + box.width + 1);
      expect(side.width).toBeLessThanOrEqual(box.width * 0.45 + 1);
      expect(text.width).toBeGreaterThan(48);
    }
    const long = records.locator(".ck-ui-row", {
      hasText: "Charlotte van der Westhuizen-Delacroix",
    });
    // A time and a pill each stay on one line.
    for (const part of [long.locator("strong"), long.getByText("Confirmed")]) {
      expect((await part.boundingBox()).height).toBeLessThan(32);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
