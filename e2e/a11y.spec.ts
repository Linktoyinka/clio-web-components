import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, open, pages } from './helpers';

for (const path of pages) {
  test(`${path} has no axe violations, no console errors, no sideways scroll`, async ({ page }) => {
    const errors = await open(page, path);
    await expectNoAxeViolations(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test.describe('narrowest and widest supported widths', () => {
  for (const width of [320, 1280]) {
    test(`every page fits ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of pages) {
        await open(page, path);
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scroll, path).toBeLessThanOrEqual(width);
      }
    });
  }
});

test('the dialog is accessible while open', async ({ page }) => {
  await open(page, '/example.html');
  await page.getByRole('button', { name: 'New matter' }).click();
  await expect(page.getByRole('dialog', { name: 'New matter' })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('small screens get a working menu', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Menu button only shows on small screens');
  await open(page, '/');
  const menu = page.getByRole('button', { name: 'Menu' });
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  await expect(nav).toBeHidden();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await nav.getByRole('link', { name: 'Data table' }).click();
  await expect(page).toHaveURL(/data-table\.html$/);
});
