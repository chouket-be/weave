import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 320],
]) {
  test(`page patterns at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const region = page.getByRole("region", { name: "Header and actions" });
    await expect(
      region.getByRole("link", { name: "New stay" }),
    ).toHaveAttribute("href", "#page-preferences-name");
    const months = region.getByRole("navigation", { name: "Stay months" });
    await months.getByRole("link", { name: "November 2026" }).focus();
    await page.keyboard.press("Enter");
    await expect(
      months.getByRole("heading", { name: "November 2026" }),
    ).toBeVisible();
    const tabs = region.getByRole("navigation", { name: "Stay views" });
    await expect(tabs.getByRole("link", { name: "Upcoming" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await tabs.getByRole("link", { name: "Archives" }).click();
    await expect(tabs.getByRole("link", { name: "Archives" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await expect(
      region.getByRole("textbox", { name: "Stay name" }),
    ).toHaveAccessibleDescription(
      "Shown in the list of stays. Enter a name for the stay.",
    );
    await region
      .getByRole("textbox", { name: "Stay name" })
      .fill("Orchard stay");
    const draft = region.getByRole("radio", { name: "Draft" });
    await draft.focus();
    await page.keyboard.press("ArrowRight");
    await expect(region.getByRole("radio", { name: "Confirmed" })).toBeChecked();
    const reminder = region.getByRole("checkbox", { name: /Reminder/ });
    await reminder.focus();
    await page.keyboard.press("Space");
    await expect(reminder).toBeChecked();
    await region
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await expect(region.getByRole("status")).toHaveText(
      "Preferences saved.",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await region.screenshot({
      path: testInfo.outputPath(`ui-page-${mode}.png`),
    });

    const trigger = region.getByRole("button", { name: "Module actions" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator("#sample-page-menu");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("link", { name: "Settings" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await region.getByRole("heading", { name: "Header and actions" }).click();
    await expect(panel).toBeHidden();
    await trigger.click();
    await panel.getByRole("button", { name: "Discard the draft" }).click();
    await expect(panel).toBeHidden();
    await expect(region.getByText("Draft discarded.")).toBeVisible();
    const undo = region.getByRole("button", { name: "Undo" });
    await expect(undo).toBeFocused();
    await expect(region.getByRole("status").filter({ hasText: "Draft discarded." })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(region.getByText("Draft discarded.")).toBeHidden();
  });
}

for (const mode of ["light", "dark"]) {
  test(`menu marks take the colour of their area in ${mode} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/docs/components/ui-primitives.html");
    await page.getByRole("button", { name: "Module actions" }).click();
    const panel = page.locator("#sample-page-menu");
    const colours = await panel.evaluate((menu) => {
      const resolve = (value) => {
        const probe = document.createElement("span");
        probe.style.color = value;
        menu.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      };
      return {
        marks: Object.fromEntries(
          [...menu.querySelectorAll(".ck-ui-menu__mark")].map((mark) => [
            mark.dataset.tone,
            getComputedStyle(mark).color,
          ]),
        ),
        success: resolve("var(--ck-success)"),
        muted: resolve("var(--ck-text-muted)"),
        petrol: resolve("var(--ck-petrol-ink)"),
      };
    });
    expect(colours.marks).toEqual({
      petrol: colours.petrol,
      success: colours.success,
      muted: colours.muted,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
