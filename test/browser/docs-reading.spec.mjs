import { expect, test } from "@playwright/test";

// Guides read at the body size of the tokens, under a title that stays a landmark, not a poster.
test("guides use a reading size and a single-line title on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const guide of ["/docs/", "/docs/create-a-weave-component/", "/docs/tokens/"]) {
    await page.goto(guide);
    const sizes = await page.evaluate(() => {
      const px = (element) => parseFloat(getComputedStyle(element).fontSize);
      const probe = document.createElement("span");
      probe.style.fontSize = "var(--ck-font-size-md)";
      document.querySelector(".ck-ui").append(probe);
      const h1 = document.querySelector("h1");
      return {
        body: px(document.querySelector(".weave-documentation-article p")),
        md: px(probe),
        titleLines: Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)),
        title: px(h1),
      };
    });
    expect(sizes.body, guide).toBe(sizes.md);
    expect(sizes.title, guide).toBeLessThanOrEqual(56);
    if (guide === "/docs/create-a-weave-component/") expect(sizes.titleLines, guide).toBe(1);
  }
});

test("guide titles take at most two lines on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const guide of ["/docs/create-a-weave-component/", "/docs/api-reference/", "/docs/weave-ui/"]) {
    await page.goto(guide);
    const lines = await page.locator("h1").evaluate(
      (h1) => Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)),
    );
    expect(lines, guide).toBeLessThanOrEqual(2);
  }
});
