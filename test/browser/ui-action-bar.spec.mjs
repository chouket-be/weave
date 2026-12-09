import { expect, test } from "@playwright/test";

for (const mode of ["light", "dark"]) {
  test(`a sticky action bar on a phone stretches Button and ck-btn alike and runs to the edges in ${mode} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/docs/components/ui-primitives.html");
    const form = page.locator("#page-preferences");
    const bar = form.locator(".ck-ui-actions[data-sticky]");
    const reset = bar.getByRole("button", { name: "Reset" });
    const save = bar.getByRole("button", { name: "Save" });
    await expect(reset).toHaveClass(/ck-btn/);
    const [barBox, resetBox, saveBox, section] = await Promise.all([
      bar.boundingBox(),
      reset.boundingBox(),
      save.boundingBox(),
      form.evaluate((element) => {
        const box = element.closest("section").getBoundingClientRect();
        const border = parseFloat(getComputedStyle(element.closest("section")).borderInlineStartWidth);
        return { left: box.left + border, right: box.right - border };
      }),
    ]);
    // Both kinds of button share the bar's width and are 48 px high.
    for (const box of [resetBox, saveBox]) expect(box.height).toBeGreaterThanOrEqual(48);
    expect(resetBox.width + saveBox.width).toBeGreaterThan(barBox.width * 0.75);
    // With bleed, the bar covers the section's padding on both sides.
    expect(Math.abs(barBox.x - section.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(barBox.x + barBox.width - section.right)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
}
