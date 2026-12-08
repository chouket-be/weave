import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const colours = {
  light: { rest: "rgb(23, 90, 99)", hover: "rgb(20, 80, 87)" },
  dark: { rest: "rgb(22, 76, 83)", hover: "rgb(19, 67, 73)" },
};

for (const mode of ["light", "dark"]) {
  test(`the primary action is petrol in ${mode} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/docs/components/index.html");
    const button = page.locator("main .ck-btn--primary").first();
    await expect(button).toHaveCSS("background-color", colours[mode].rest);
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
    await button.hover();
    await expect(button).toHaveCSS("background-color", colours[mode].hover);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
