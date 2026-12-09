import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [mode, width] of [["light", 1440], ["dark", 390]]) {
  test(`a confirmation lists its effects and can lead elsewhere in ${mode} mode at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/docs/components/ui-primitives.html");

    await page.getByRole("button", { name: "Remove access" }).click();
    const access = page.getByRole("dialog", { name: "Remove Camille Laurent's access?" });
    const effects = access.getByRole("list", { name: "What changes" });
    await expect(effects.getByRole("listitem")).toHaveText([
      "AccessRemoved from the two modules they use",
      "Their historyKept, without their name",
      "Open requests reassigned to you",
    ]);
    // The list comes before the actions, and the cancel button has a border.
    const [list, actions] = await Promise.all([
      effects.boundingBox(),
      access.locator(".ck-ui-dialog__actions").boundingBox(),
    ]);
    expect(list.y + list.height).toBeLessThanOrEqual(actions.y);
    const cancel = access.getByRole("button", { name: "Keep access" });
    await expect(cancel).toHaveAttribute("data-tone", "outline");
    await expect(cancel).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(access).toBeHidden();

    await page.getByRole("button", { name: "Delete property" }).click();
    const blocked = page.getByRole("dialog", { name: "Delete the property?" });
    const open = blocked.getByRole("link", { name: "Open the bookings" });
    await expect(open).toHaveAttribute("href", "#records-heading");
    await expect(open).toHaveCSS("text-decoration-line", "none");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Tab");
    await expect(open).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(blocked).toBeHidden();
    await expect(page).toHaveURL(/#records-heading$/);
  });
}
