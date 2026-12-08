import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 320],
  ["dark", 320],
  ["light", 390],
  ["dark", 390],
]) {
  test(`module views stay on one line in ${mode} mode at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const region = page.getByRole("region", { name: "Header and actions" });
    for (const count of [3, 4, 5]) {
      const nav = region.getByRole("navigation", {
        name: `Module views, ${count}`,
      });
      const links = await nav.getByRole("link").all();
      expect(links).toHaveLength(count);
      const list = await nav.locator("ul").boundingBox();
      const widths = [];
      let top;
      for (const link of links) {
        const box = await link.boundingBox();
        top ??= box.y;
        // One row, and every label fits in its column.
        expect(Math.abs(box.y - top)).toBeLessThan(2);
        expect(box.height).toBeGreaterThanOrEqual(44);
        widths.push(Math.round(box.width));
        expect(await link.evaluate((a) => a.scrollWidth <= a.clientWidth)).toBe(
          true,
        );
      }
      // Equal columns that fill the width of the segmented control.
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      const last = await links.at(-1).boundingBox();
      expect(last.x + last.width).toBeGreaterThan(list.x + list.width - 12);
      // The current view stays distinct from the others.
      const [current, other] = await Promise.all([
        links[1].evaluate((a) => {
          const s = getComputedStyle(a);
          return s.backgroundColor;
        }),
        links[0].evaluate((a) => getComputedStyle(a).backgroundColor),
      ]);
      expect(current).not.toBe(other);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
