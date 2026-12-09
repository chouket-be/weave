import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("a Field ties its help and error to its control", async ({ page }) => {
  await page.goto("/docs/components/ui-primitives.html");
  const email = page.getByRole("textbox", { name: "Email address" });
  await expect(email).toHaveAttribute("id", "reply-email");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription(
    "We reply to this address. Check the reply address.",
  );
  // The help and error are not part of the field's name.
  await expect(email).toHaveAccessibleName("Email address");
  for (const mode of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test("fields keep 14 px text with a fine pointer", async ({ page }) => {
  await page.goto("/docs/components/ui-primitives.html");
  await expect(page.getByLabel("Title", { exact: true })).toHaveCSS("font-size", "14px");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("inputs, selects, textareas and suggestion fields use 16 px text", async ({ page }) => {
    await page.goto("/docs/components/ui-primitives.html");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const field of [
      page.getByRole("textbox", { name: "Title", exact: true }),
      page.getByRole("combobox", { name: /^Time slot/ }),
      page.getByRole("textbox", { name: "Message", exact: true }),
    ]) {
      await expect(field).toHaveCSS("font-size", "16px");
    }
    await page.goto("/docs/components/ui.html");
    const contact = page.getByRole("combobox", { name: "Related contact" });
    await expect(contact).toHaveCSS("font-size", "16px");
    await contact.fill("lou");
    const option = page.getByRole("option", { name: /Lou Martin/ });
    // The avatar leads the option and stays out of its name.
    await expect(option.locator(".ck-ui-avatar")).toBeVisible();
    await expect(option).toHaveAccessibleName(/^Lou Martin/);
    const [lead, label] = await Promise.all([
      option.locator(".ck-ui-avatar").boundingBox(),
      option.getByText("Lou Martin").boundingBox(),
    ]);
    expect(lead.x + lead.width).toBeLessThanOrEqual(label.x);
  });
});
