import { expect, test } from "@playwright/test";

for (const mode of ["light", "dark"]) {
  test(`a danger link and a button drawn as one share the danger colour and the link's underline in ${mode} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/docs/components/ui-primitives.html");
    const link = page.getByRole("link", { name: "Remove the time slot" });
    const button = page.getByRole("button", { name: "Delete the draft" });
    const style = (locator) =>
      locator.evaluate((element) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--ck-danger)";
        element.parentElement.append(probe);
        const danger = getComputedStyle(probe).color;
        probe.remove();
        const css = getComputedStyle(element);
        return {
          danger,
          color: css.color,
          line: css.textDecorationLine,
          height: element.getBoundingClientRect().height,
          background: css.backgroundColor,
        };
      });
    for (const target of [link, button]) {
      const css = await style(target);
      expect(css.color).toBe(css.danger);
      expect(css.line).toContain("underline");
      expect(css.height).toBeGreaterThanOrEqual(44);
    }
    expect((await style(button)).background).toBe("rgba(0, 0, 0, 0)");
    await button.focus();
    expect(
      await button.evaluate((element) => getComputedStyle(element).outlineStyle),
    ).not.toBe("none");
  });
}
