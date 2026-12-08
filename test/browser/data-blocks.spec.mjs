import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [
  ["light", 1440],
  ["dark", 320],
]) {
  test(`data blocks at ${width}px`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-data-blocks.html");
    const region = page.getByRole("region", { name: "Data blocks", exact: true });
    const table = region.getByRole("table", { name: "Bookings list" });
    await expect(table.locator("caption")).toHaveText("Bookings list");
    await expect(table.getByRole("columnheader")).toHaveText([
      "Client",
      "Date",
      "Status",
      "Deposit",
    ]);
    await expect(region.getByText("Nothing here yet.")).toBeVisible();

    await region.getByRole("textbox", { name: "Client" }).fill("Camille Laurent");
    await region.getByLabel("Date").fill("2026-12-24");
    await region.getByRole("combobox", { name: "Status" }).selectOption("Confirmed");
    const deposit = region.getByRole("spinbutton", { name: "Deposit" });
    await expect(deposit).toHaveAttribute("step", "any");
    await deposit.fill("12.50");
    await region.getByRole("button", { name: "Add booking" }).click();
    await expect(region.getByRole("status")).toHaveText("Booking added.");
    const row = table.getByRole("row", { name: /Camille Laurent/ });
    await expect(row).toContainText("2026-12-24");
    await expect(row).toContainText("Confirmed");
    await expect(row).toContainText("12.50");
    await expect(region.getByRole("textbox", { name: "Client" })).toHaveValue("");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await region.screenshot({
      path: testInfo.outputPath(`data-blocks-${mode}.png`),
    });

    const failing = page.getByRole("region", {
      name: "Data blocks with a refusing server",
      exact: true,
    });
    await failing.getByRole("textbox", { name: "Client" }).fill("Noor Haddad");
    await failing.getByLabel("Date").fill("2026-12-30");
    await failing.getByRole("button", { name: "Add booking" }).click();
    await expect(failing.getByRole("status")).toHaveText("The server refused the record.");
    await expect(failing.getByRole("textbox", { name: "Client" })).toHaveValue("Noor Haddad");

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("data blocks without records", async ({ page }) => {
  await page.goto("/docs/components/ui-data-blocks.html");
  const region = page.getByRole("region", {
    name: "Data blocks without records",
    exact: true,
  });
  await expect(region.getByText("These records are not available.")).toBeVisible();
  await expect(region.getByRole("button", { name: "Add booking" })).toBeDisabled();
});
