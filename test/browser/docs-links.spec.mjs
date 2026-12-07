import { expect, test } from "@playwright/test";

// Every guide of the documentation site links only to files that the built site serves.
test("documentation pages link only to served files", async ({ page, request, baseURL }) => {
  await page.goto("/docs/");
  const guides = await page
    .locator("a[href^='/docs/']")
    .evaluateAll((links) => [...new Set(links.map((link) => new URL(link.href).pathname))]);
  const broken = [];
  for (const guide of ["/docs/", ...guides]) {
    await page.goto(guide);
    const targets = await page
      .locator("main a[href], main img[src]")
      .evaluateAll((elements) => elements.map((element) => element.href || element.src));
    for (const target of new Set(targets)) {
      const url = new URL(target);
      if (url.origin !== new URL(baseURL).origin) continue;
      const response = await request.get(url.pathname);
      // The preview server answers unknown paths with an HTML page, so a file must not come back as HTML.
      const isFile = /\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith(".html");
      const html = (response.headers()["content-type"] ?? "").includes("text/html");
      if (!response.ok() || (isFile && html)) broken.push(`${guide} → ${url.pathname} (${response.status()})`);
    }
  }
  expect(broken).toEqual([]);
});
