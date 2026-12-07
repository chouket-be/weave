import { expect, test } from "@playwright/test";

// On a phone, code names in documentation tables stay whole: `version`, not `ver`/`sio`/`n`.
test("documentation tables keep short code names on one line at 390 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/api-reference/");
  const broken = await page
    .locator(".weave-documentation-table td code")
    .evaluateAll((codes) =>
      codes
        // A name without a break opportunity (no slash, hyphen or space) must render on one line.
        .filter((code) => !/[\s/-]/.test(code.textContent))
        .filter((code) => code.getClientRects().length > 1 || code.getBoundingClientRect().height > 2 * parseFloat(getComputedStyle(code).fontSize))
        .map((code) => code.textContent),
    );
  expect(broken).toEqual([]);
});
