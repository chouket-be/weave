import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Studio primitives use native keyboard interactions and pass Axe in both modes", async ({
  page,
}, testInfo) => {
  await page.goto("/docs/components/ui-primitives.html");
  const interactions = page.getByRole("button", {
    name: "Interactions",
    exact: true,
  });
  await interactions.focus();
  await page.keyboard.press("Enter");
  await expect(interactions).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Interface", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await page.getByLabel("Title").fill("Reminder");
  await page.getByRole("checkbox", { name: "Simulate a failure" }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("checkbox", { name: "Simulate a failure" }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toHaveText("Draft saved.");
  await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
  for (const mode of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath("ui-primitives-" + mode + ".png"),
      fullPage: true,
    });
  }
});

for (const [mode, width] of [["light", 1440], ["dark", 390]]) {
  test(`dialogs are keyboard accessible in ${mode} mode at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");
    const detailsTrigger = page.getByRole("button", { name: "View draft" });
    await detailsTrigger.focus();
    await page.keyboard.press("Enter");
    const details = page.getByRole("dialog", { name: "Call-back draft" });
    await expect(details.getByRole("button", { name: "Close" })).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(details).toBeHidden();
    await expect(detailsTrigger).toBeFocused();

    await page.keyboard.press("Tab");
    const trigger = page.getByRole("button", { name: "Close draft" });
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Space");
    const confirm = page.getByRole("dialog", { name: "Close the draft?" });
    const cancel = confirm.getByRole("button", { name: "Cancel" });
    const discard = confirm.getByRole("button", { name: "Close without saving" });
    const save = confirm.getByRole("button", { name: "Save and close" });
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(discard).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(save).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(trigger).not.toBeFocused();
    if (!(await cancel.evaluate((button) => document.activeElement === button)))
      await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`ui-confirm-${mode}.png`) });
    await page.keyboard.press("Space");
    await expect(confirm).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await discard.click();
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("status")).toBeEmpty();

    await trigger.click();
    await save.click();
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("status")).toHaveText("Draft saved.");
    await expect(trigger).toBeFocused();
  });
}
