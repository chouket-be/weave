import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const mode of ["light", "dark"]) {
  test(`a paused row is muted, says so in words and keeps its link in ${mode} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/docs/components/ui-primitives.html");
    const list = page.getByRole("list", { name: "Discounts" });
    const active = list.getByRole("link", { name: /Early booking/ });
    const paused = list.getByRole("link", { name: /Long stay/ });
    // The state reads without colour: its label is part of the link's name.
    await expect(paused).toHaveAccessibleName(/Paused/);
    await expect(active).not.toHaveAccessibleName(/Paused/);
    const colours = (row) =>
      row.evaluate((element) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--ck-text-muted)";
        element.append(probe);
        const muted = getComputedStyle(probe).color;
        probe.remove();
        const colour = (selector) =>
          getComputedStyle(element.querySelector(selector)).color;
        return {
          muted,
          title: colour(".ck-ui-row__title"),
          meta: colour(".ck-ui-row__meta"),
          figure: colour(".ck-ui-row__side strong"),
          height: element.getBoundingClientRect().height,
        };
      });
    const off = await colours(paused);
    const on = await colours(active);
    for (const part of ["title", "meta", "figure"]) expect(off[part]).toBe(off.muted);
    expect(on.title).not.toBe(on.muted);
    expect(off.height).toBeGreaterThanOrEqual(44);
    await paused.focus();
    expect(
      await paused.evaluate((element) => getComputedStyle(element).outlineStyle),
    ).not.toBe("none");
    expect(
      (await new AxeBuilder({ page }).include(".specimen-records").analyze()).violations,
    ).toEqual([]);
  });
}
