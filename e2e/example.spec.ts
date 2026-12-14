import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

const rows = (page: Page) => page.getByRole('table', { name: 'Matters' }).locator('tbody tr');

test.beforeEach(async ({ page }) => {
  await open(page, '/example.html');
});

test('is linked from the overview', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('link', { name: 'Open the Matters example' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Matters' })).toBeVisible();
});

test('filters by search, status and attorney', async ({ page }) => {
  await expect(rows(page)).toHaveCount(12);
  await page.getByRole('searchbox', { name: 'Search' }).fill('estate');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('00142-Henderson');
  await page.getByRole('searchbox', { name: 'Search' }).fill('');
  await page.getByRole('combobox', { name: 'Status' }).selectOption('Pending');
  await expect(rows(page)).toHaveCount(3);
  await page
    .getByRole('combobox', { name: 'Responsible attorney' })
    .selectOption('Hannah Lindqvist');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('00134-Sandhu');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(rows(page)).toHaveCount(12);
});

test('shows an empty state when nothing matches', async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search' }).fill('no such matter');
  await expect(page.getByRole('cell', { name: 'No matters match these filters' })).toBeVisible();
});

test('sorts by unbilled amount with aria-sort', async ({ page }) => {
  const header = page.getByRole('columnheader', { name: 'Unbilled' });
  await page.getByRole('button', { name: 'Unbilled' }).click();
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await expect(rows(page).first()).toContainText('00169-Fontaine');
  await page.getByRole('button', { name: 'Unbilled' }).click();
  await expect(header).toHaveAttribute('aria-sort', 'descending');
  await expect(rows(page).first()).toContainText('00163-Prairie Seed');
});

test('creates a matter through the dialog, with validation, toast and undo', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'New matter' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'New matter' });
  // Footer buttons are slotted light-DOM children of the host, not of the inner <dialog>.
  const host = page.locator('#matter-dialog');
  await expect(page.getByRole('textbox', { name: 'Client' })).toBeFocused();

  await host.getByRole('button', { name: 'Create matter' }).click();
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Client' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );

  await page.getByRole('textbox', { name: 'Client' }).fill('Wapiti Ridge Outfitters Ltd.');
  await page.getByRole('textbox', { name: 'Description' }).fill('Trademark registration');
  await host.getByRole('combobox', { name: 'Practice area' }).selectOption('Corporate');
  await host.getByRole('combobox', { name: 'Responsible attorney' }).selectOption('Daniel Mbeki');
  await host.getByRole('button', { name: 'Create matter' }).click();

  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(rows(page)).toHaveCount(13);
  await expect(rows(page).first()).toContainText('00170-Wapiti');
  const toast = page.getByRole('status').filter({ hasText: 'created' });
  await expect(toast).toContainText('Matter 00170-Wapiti created');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rows(page)).toHaveCount(12);
});

test('Escape closes the dialog and returns focus', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'New matter' });
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'New matter' })).toBeHidden();
  await expect(opener).toBeFocused();
});

test('closes selected matters after confirmation', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Select 00142-Henderson' }).check();
  await page.getByRole('checkbox', { name: 'Select 00098-Tremblay' }).check();
  await expect(page.getByText('2 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Close matters' }).click();

  const confirm = page.getByRole('dialog', { name: 'Close 2 matters?' });
  const host = page.locator('#close-dialog');
  await expect(host.getByRole('button', { name: 'Keep open' })).toBeFocused();
  await host.getByRole('button', { name: 'Close matters' }).click();
  await expect(confirm).toBeHidden();

  await page.getByRole('combobox', { name: 'Status' }).selectOption('Closed');
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole('status').filter({ hasText: 'matters closed' })).toBeVisible();
});

test('select-all selects every visible row', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Select all rows' }).check();
  await expect(page.getByText('12 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(page.getByText('12 selected')).toBeHidden();
});
