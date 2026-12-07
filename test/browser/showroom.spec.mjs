import { expect, test } from '@playwright/test';

const showroom = '/docs/components/index.html';
const dashboard = '/docs/components/app.html';

test('theme follows the system until explicitly switched, then persists across demos', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(showroom);

  const root = page.locator('html');
  const switchToLight = page.getByRole('button', { name: 'Switch to light theme', exact: true });
  const switchToDark = page.getByRole('button', { name: 'Switch to dark theme', exact: true });
  await expect(root).toHaveCSS('color-scheme', 'dark');
  await expect(switchToLight).toBeVisible();
  expect(await switchToLight.getAttribute('aria-pressed')).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('chouket-theme'))).toBeNull();

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveCSS('color-scheme', 'light');
  await expect(switchToDark).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('chouket-theme'))).toBeNull();

  await switchToDark.press('Enter');
  await expect(root).toHaveCSS('color-scheme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('chouket-theme'))).toBe('dark');

  await page.getByRole('link', { name: 'View the product example' }).click();
  await expect(page).toHaveURL(dashboard);
  await expect(root).toHaveCSS('color-scheme', 'dark');
  await switchToLight.click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveCSS('color-scheme', 'light');
  await expect(switchToDark).toBeVisible();
  await page.reload();
  await expect(root).toHaveCSS('color-scheme', 'light');
  await expect(switchToDark).toBeVisible();
});

test('dashboard anchors reflect the current location on deep links, clicks and history', async ({ page }) => {
  await page.goto(`${dashboard}#activity`);
  const navigation = page.getByRole('navigation', { name: 'Workspace navigation' });
  const currentLink = navigation.locator('[aria-current="location"]');
  await expect(currentLink).toHaveText('Activity');

  await navigation.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(`${dashboard}#projects`);
  await expect(currentLink).toHaveText('Projects');

  await page.goBack();
  await expect(page).toHaveURL(`${dashboard}#activity`);
  await expect(currentLink).toHaveText('Activity');
});

test('keyboard tabs keep feedback local and the form still uses native validation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(showroom);
  const actionsTab = page.getByRole('tab', { name: 'Actions' });
  const formsTab = page.getByRole('tab', { name: 'Forms' });
  const actions = page.getByRole('tabpanel', { name: 'Actions' });
  const forms = page.getByRole('tabpanel', { name: 'Forms' });
  const product = page.getByRole('link', { name: 'View the product example' });
  const action = actions.getByRole('button', { name: 'Preview an action' });
  const actionStatus = actions.getByRole('status');
  const formStatus = forms.getByRole('status');
  const email = forms.getByRole('textbox', { name: 'Email address' });
  const validate = forms.getByRole('button', { name: 'Validate example' });

  await expect(product).toBeVisible();
  await action.hover();
  await page.mouse.down();
  await expect(action).toHaveCSS('transform', 'none');
  await page.mouse.up();
  await expect(actionStatus).toHaveText(/Primary action clicked/);

  await actionsTab.press('ArrowRight');
  await expect(formsTab).toBeFocused();
  await expect(formsTab).toHaveAttribute('aria-selected', 'true');
  await expect(actions).toBeHidden();
  await expect(product).toBeVisible();
  await expect(formStatus).toBeEmpty();
  await expect(page.getByText(/Primary action clicked/)).toBeHidden();

  await email.fill('camille@example.com');
  await validate.click();
  await expect(formStatus).toHaveText(/Form validated locally/);

  await email.fill('not-an-email');
  await expect(formStatus).toBeEmpty();
  await validate.click();
  await expect(email).toBeFocused();
  expect(await email.evaluate(field => field.validationMessage)).not.toBe('');
  await expect(formStatus).toBeEmpty();

  await email.fill('camille@example.com');
  await email.press('Enter');
  await expect(formStatus).toHaveText(/Form validated locally/);
  await formsTab.press('ArrowLeft');
  await expect(actionsTab).toBeFocused();
  await expect(page.getByText(/Form validated locally/)).toBeHidden();
  await actionsTab.press('ArrowRight');
  await product.click();
  await expect(page).toHaveURL(dashboard);
});
